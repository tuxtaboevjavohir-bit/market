// Сервер Gulmar: отдаёт сайт, хранит товары и заказы в Postgres,
// пускает в админку по паролю и шлёт новые заказы в Telegram.
//
// Переменные окружения:
//   DATABASE_URL        — строка подключения к Postgres (на Render подставляется сама)
//   ADMIN_PASSWORD      — пароль от админки
//   SESSION_SECRET      — любая длинная случайная строка (на Render генерируется сама)
//   TELEGRAM_BOT_TOKEN  — токен бота от @BotFather (необязательно)
//   TELEGRAM_CHAT_ID    — куда слать заказы (необязательно: можно подписаться, написав боту пароль)
//   PORT                — порт (на Render подставляется сам)

import express from 'express'
import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { CATEGORIES, SEED_PRODUCTS } from './catalog.gen.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.join(__dirname, '..', 'dist')
const PORT = Number(process.env.PORT || 3000)
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || ''
const SECRET = process.env.SESSION_SECRET || crypto.createHash('sha256').update('gulmar:' + ADMIN_PASSWORD).digest('hex')
const TG_TOKEN = process.env.TELEGRAM_BOT_TOKEN || ''
const PUBLIC_URL = process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || ''

if (!process.env.DATABASE_URL) {
  console.error('Нет DATABASE_URL — подключите базу Postgres.')
  process.exit(1)
}
if (!ADMIN_PASSWORD) console.warn('ADMIN_PASSWORD не задан — вход в админку отключён.')

const dbUrl = process.env.DATABASE_URL
const pool = new pg.Pool({
  connectionString: dbUrl,
  ssl: /\.render\.com|sslmode=require/.test(dbUrl) ? { rejectUnauthorized: false } : false, // внутренний адрес Render работает без SSL
  max: 5,
})
const q = (text, params) => pool.query(text, params)

/* ─────────── База ─────────── */

async function migrate() {
  await q(`
    create table if not exists products (
      id text primary key, data jsonb not null, pos int not null default 0, updated_at timestamptz not null default now());
    create table if not exists categories (
      id text primary key, data jsonb not null, pos int not null default 0);
    create table if not exists orders (
      id text primary key, data jsonb not null, status text not null default 'new', created_at timestamptz not null default now());
    create table if not exists images (
      id text primary key, mime text not null, bytes bytea not null, created_at timestamptz not null default now());
    create table if not exists settings (key text primary key, value jsonb not null);
    create sequence if not exists order_no start 10501;
  `)
  const { rows } = await q('select count(*)::int as n from products')
  if (rows[0].n === 0) {
    console.log(`Первый запуск: загружаю ${SEED_PRODUCTS.length} товаров и ${CATEGORIES.length} категорий`)
    const client = await pool.connect()
    try {
      await client.query('begin')
      for (const [i, p] of SEED_PRODUCTS.entries())
        await client.query('insert into products (id, data, pos) values ($1, $2, $3) on conflict do nothing', [p.id, p, i])
      for (const [i, c] of CATEGORIES.entries())
        await client.query('insert into categories (id, data, pos) values ($1, $2, $3) on conflict do nothing', [c.id, c, i])
      await client.query('commit')
    } catch (e) { await client.query('rollback'); throw e } finally { client.release() }
  } else {
    // новые категории из кода добавляем, существующие не трогаем
    for (const [i, c] of CATEGORIES.entries())
      await q('insert into categories (id, data, pos) values ($1, $2, $3) on conflict do nothing', [c.id, c, i])
  }
}

async function getSetting(key, fallback) {
  const { rows } = await q('select value from settings where key = $1', [key])
  return rows.length ? rows[0].value : fallback
}
const setSetting = (key, value) =>
  q('insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value', [key, JSON.stringify(value)])

/* ─────────── Вход в админку ─────────── */

const sign = (payload) => crypto.createHmac('sha256', SECRET).update(payload).digest('base64url')
function makeToken() {
  const payload = `admin.${Date.now() + 30 * 24 * 3600 * 1000}`
  return `${payload}.${sign(payload)}`
}
function checkToken(token) {
  if (!token) return false
  const i = token.lastIndexOf('.')
  if (i < 0) return false
  const payload = token.slice(0, i), sig = token.slice(i + 1)
  const good = sign(payload)
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return false
  return Number(payload.split('.')[1]) > Date.now()
}
const samePassword = (a) => {
  if (!ADMIN_PASSWORD) return false
  const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(ADMIN_PASSWORD).digest()
  return crypto.timingSafeEqual(x, y)
}
function admin(req, res, next) {
  const h = req.get('authorization') || ''
  if (checkToken(h.replace(/^Bearer\s+/i, ''))) return next()
  res.status(401).json({ error: 'Нужно войти в админку' })
}

// простая защита от перебора пароля
const attempts = new Map()
function tooMany(ip) {
  const now = Date.now(), a = (attempts.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000)
  attempts.set(ip, a)
  return a.length >= 10
}

/* ─────────── Картинки: data:URL → таблица images ─────────── */

async function storeImages(p) {
  const done = new Map()
  for (const key of ['img', 'photo']) {
    const v = p[key]
    if (typeof v !== 'string' || !v.startsWith('data:')) continue
    if (done.has(v)) { p[key] = done.get(v); continue }
    const m = v.match(/^data:([\w/+.-]+);base64,(.+)$/)
    if (!m) continue
    const id = crypto.randomUUID()
    await q('insert into images (id, mime, bytes) values ($1, $2, $3)', [id, m[1], Buffer.from(m[2], 'base64')])
    p[key] = `/api/img/${id}`
    done.set(v, p[key])
  }
  return p
}

/* ─────────── Telegram ─────────── */

async function tg(method, body) {
  if (!TG_TOKEN) return null
  try {
    const r = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/${method}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    })
    return await r.json()
  } catch (e) { console.error('Telegram:', e.message); return null }
}

async function chats() {
  const list = new Set(await getSetting('tg_chats', []))
  if (process.env.TELEGRAM_CHAT_ID) for (const id of process.env.TELEGRAM_CHAT_ID.split(',')) list.add(Number(id.trim()) || id.trim())
  return [...list]
}

const money = (n) => `${Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} ₸`
const esc = (s) => String(s ?? '').replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))
const PAY = { kaspi: 'Kaspi', card: 'Картой курьеру', cash: 'Наличными' }

async function notifyOrder(o) {
  const ids = await chats()
  if (!ids.length) return
  const lines = o.lines.map((l) => `• ${esc(l.name)} (${esc(l.unit)}) × ${l.qty} = ${money(l.price * l.qty)}`).join('\n')
  const c = o.customer
  const text =
    `🛒 <b>Новый заказ ${esc(o.id)}</b>\n\n${lines}\n\n` +
    `Товары: ${money(o.subtotal)}\nДоставка: ${o.delivery ? money(o.delivery) : 'бесплатно'}` +
    (o.discount ? `\nСкидка: −${money(o.discount)}` : '') +
    `\n<b>Итого: ${money(o.total)}</b>\n\n` +
    `👤 ${esc(c.name)}\n📞 ${esc(c.phone)}\n📍 ${esc(c.address)}${c.apt ? ', кв. ' + esc(c.apt) : ''}\n` +
    `🕒 ${esc(o.slot)}\n💳 ${PAY[o.payment] || esc(o.payment)}` +
    (c.comment ? `\n💬 ${esc(c.comment)}` : '') +
    (PUBLIC_URL ? `\n\n<a href="${PUBLIC_URL}/#admin-orders">Открыть в админке</a>` : '')
  for (const chat_id of ids) await tg('sendMessage', { chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true })
}

// сообщения боту: /start — подсказка, пароль от админки — подписка на заказы
async function onTelegramUpdate(u) {
  const m = u.message
  if (!m || !m.text) return
  const text = m.text.trim(), chat = m.chat.id
  if (samePassword(text.replace(/^\/start\s*/, ''))) {
    const list = new Set(await getSetting('tg_chats', []))
    list.add(chat)
    await setSetting('tg_chats', [...list])
    await tg('sendMessage', { chat_id: chat, text: '✅ Готово! Сюда будут приходить новые заказы Gulmar.\nОтписаться: /stop' })
  } else if (text === '/stop') {
    const list = (await getSetting('tg_chats', [])).filter((x) => x !== chat)
    await setSetting('tg_chats', list)
    await tg('sendMessage', { chat_id: chat, text: 'Вы отписались от заказов.' })
  } else {
    await tg('sendMessage', { chat_id: chat, text: 'Это бот заказов магазина Gulmar. Отправьте пароль от админки, чтобы получать новые заказы.' })
  }
}

const HOOK = crypto.createHash('sha256').update('hook:' + SECRET).digest('hex').slice(0, 32)
async function setupTelegram() {
  if (!TG_TOKEN) return console.log('Telegram: токен не задан, уведомления выключены')
  if (PUBLIC_URL) {
    const r = await tg('setWebhook', { url: `${PUBLIC_URL}/api/tg/${HOOK}`, allowed_updates: ['message'] })
    console.log('Telegram webhook:', r?.ok ? 'ok' : r)
  } else {
    // локально — опрос
    await tg('deleteWebhook', {})
    let offset = 0
    const poll = async () => {
      const r = await tg('getUpdates', { offset, timeout: 25 })
      for (const u of r?.result ?? []) { offset = u.update_id + 1; await onTelegramUpdate(u).catch(console.error) }
      setTimeout(poll, r ? 0 : 5000)
    }
    poll()
  }
}

/* ─────────── HTTP ─────────── */

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '8mb' }))

const wrap = (fn) => (req, res) => fn(req, res).catch((e) => { console.error(e); res.status(500).json({ error: 'Ошибка сервера' }) })

app.get('/api/health', wrap(async (_req, res) => { await q('select 1'); res.json({ ok: true }) }))

app.get('/api/catalog', wrap(async (_req, res) => {
  const [p, c] = await Promise.all([
    q('select data from products order by pos, updated_at desc'),
    q('select data from categories order by pos'),
  ])
  res.set('cache-control', 'no-cache')
  res.json({ products: p.rows.map((r) => r.data), categories: c.rows.map((r) => r.data) })
}))

app.get('/api/img/:id', wrap(async (req, res) => {
  const { rows } = await q('select mime, bytes from images where id = $1', [req.params.id])
  if (!rows.length) return res.status(404).end()
  res.set('content-type', rows[0].mime).set('cache-control', 'public, max-age=31536000, immutable').send(rows[0].bytes)
}))

app.post('/api/login', wrap(async (req, res) => {
  const ip = req.ip
  if (tooMany(ip)) return res.status(429).json({ error: 'Слишком много попыток. Подождите 10 минут.' })
  if (!samePassword(req.body?.password ?? '')) {
    attempts.get(ip).push(Date.now())
    return res.status(401).json({ error: 'Неверный пароль' })
  }
  res.json({ token: makeToken() })
}))

app.put('/api/products/:id', admin, wrap(async (req, res) => {
  const p = await storeImages({ ...req.body, id: req.params.id })
  if (!p.name || !p.cat || typeof p.price !== 'number') return res.status(400).json({ error: 'Не хватает названия, категории или цены' })
  const exists = await q('select 1 from products where id = $1', [p.id])
  if (exists.rows.length) await q('update products set data = $2, updated_at = now() where id = $1', [p.id, p])
  else await q('insert into products (id, data, pos) values ($1, $2, (select coalesce(min(pos), 0) - 1 from products))', [p.id, p])
  res.json(p)
}))

app.put('/api/products', admin, wrap(async (req, res) => {
  const list = Array.isArray(req.body) ? req.body : []
  for (const p of list) if (p && p.id) await q('update products set data = $2, updated_at = now() where id = $1', [p.id, p])
  res.json({ ok: true, n: list.length })
}))

app.delete('/api/products/:id', admin, wrap(async (req, res) => {
  await q('delete from products where id = $1', [req.params.id])
  res.json({ ok: true })
}))

app.put('/api/categories/:id', admin, wrap(async (req, res) => {
  const c = await storeImages({ ...req.body, id: req.params.id })
  await q('insert into categories (id, data) values ($1, $2) on conflict (id) do update set data = excluded.data', [c.id, c])
  res.json(c)
}))

// оформление заказа: цены пересчитываем по базе, чтобы их нельзя было подменить
app.post('/api/orders', wrap(async (req, res) => {
  const o = req.body || {}
  const c = o.customer || {}
  if (!Array.isArray(o.lines) || !o.lines.length) return res.status(400).json({ error: 'Корзина пуста' })
  if (!c.name || !c.phone || !c.address) return res.status(400).json({ error: 'Укажите имя, телефон и адрес' })
  const ids = o.lines.map((l) => String(l.id))
  const { rows } = await q('select id, data from products where id = any($1)', [ids])
  const byId = new Map(rows.map((r) => [r.id, r.data]))
  const lines = []
  for (const l of o.lines) {
    const p = byId.get(String(l.id))
    const qty = Math.max(1, Math.min(99, Math.floor(Number(l.qty) || 1)))
    if (!p) continue
    lines.push({ id: p.id, name: p.name, img: p.img, price: p.price, unit: p.unit, qty })
  }
  if (!lines.length) return res.status(400).json({ error: 'Товары из корзины больше не продаются' })
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0)
  const promos = { GULMAR10: 0.1, 'ГУЛМАР10': 0.1 }
  const rate = promos[String(o.promo || '').toUpperCase()] || 0
  const discount = Math.round(subtotal * rate)
  const FREE_FROM = 10000, FEE = 990
  const delivery = subtotal >= FREE_FROM ? 0 : FEE
  const id = 'S' + (await q("select nextval('order_no') as n")).rows[0].n
  const order = {
    id, createdAt: new Date().toISOString(), lines, subtotal, delivery, discount, total: subtotal - discount + delivery,
    customer: { name: String(c.name).slice(0, 80), phone: String(c.phone).slice(0, 30), address: String(c.address).slice(0, 200),
      apt: c.apt ? String(c.apt).slice(0, 20) : undefined, comment: c.comment ? String(c.comment).slice(0, 500) : undefined },
    slot: String(o.slot || '').slice(0, 60), payment: ['kaspi', 'card', 'cash'].includes(o.payment) ? o.payment : 'kaspi',
    status: 'new',
  }
  await q('insert into orders (id, data, status) values ($1, $2, $3) ', [order.id, order, 'new'])
  notifyOrder(order).catch(console.error)
  res.json(order)
}))

app.get('/api/orders', admin, wrap(async (_req, res) => {
  const { rows } = await q('select data, status from orders order by created_at desc limit 1000')
  res.json(rows.map((r) => ({ ...r.data, status: r.status })))
}))

app.patch('/api/orders/:id', admin, wrap(async (req, res) => {
  const s = req.body?.status
  if (!['new', 'assembling', 'delivering', 'done', 'cancelled'].includes(s)) return res.status(400).json({ error: 'Неизвестный статус' })
  await q('update orders set status = $2 where id = $1', [req.params.id, s])
  res.json({ ok: true })
}))

app.get('/api/telegram', admin, wrap(async (_req, res) => {
  res.json({ enabled: !!TG_TOKEN, chats: (await chats()).length, bot: TG_TOKEN ? (await tg('getMe', {}))?.result?.username : null })
}))

app.post(`/api/tg/${HOOK}`, wrap(async (req, res) => { res.json({ ok: true }); onTelegramUpdate(req.body).catch(console.error) }))

app.use('/api', (_req, res) => res.status(404).json({ error: 'Не найдено' }))

// сайт
app.use(express.static(DIST, {
  setHeaders: (res, file) => {
    if (file.endsWith('index.html')) res.set('cache-control', 'no-cache')
    else if (/[\\/]assets[\\/]/.test(file)) res.set('cache-control', 'public, max-age=31536000, immutable')
    else res.set('cache-control', 'public, max-age=86400')
  },
}))
app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')))

await migrate()
app.listen(PORT, () => console.log(`Gulmar слушает порт ${PORT}`))
setupTelegram().catch(console.error)
