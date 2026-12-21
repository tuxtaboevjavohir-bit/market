import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, BarChart3, ImagePlus, LayoutGrid, Lock, LogOut, Package, Pencil, Percent, Plus, RefreshCw, RotateCcw, Search, Send, ShoppingCart, Trash2, Users } from 'lucide-react'
import { STATUS, type Order, type OrderStatus, useShop, useUI } from '../store'
import { inCat, type CategoryId, type Product } from '../data/catalog'
import { cx, fileToImage, fmtDate, imgSrc, norm, pct, picSrc, plural, tenge, uid } from '../lib/util'
import { Button, Field, Modal, inputCls } from '../components/ui'
import { api, auth, online } from '../lib/api'
import { Logo } from '../components/ui'

/** Выполнить действие админки и показать ошибку, если сервер её вернул. */
const fail = (e: unknown) => useUI.getState().toast({ text: (e as Error).message || 'Не удалось сохранить', tone: 'err' })

const TABS = [
  { k: 'overview', label: 'Обзор', icon: BarChart3 },
  { k: 'products', label: 'Товары', icon: Package },
  { k: 'orders', label: 'Заказы', icon: ShoppingCart },
  { k: 'customers', label: 'Клиенты', icon: Users },
  { k: 'categories', label: 'Категории', icon: LayoutGrid },
  { k: 'discounts', label: 'Скидки', icon: Percent },
] as const
type Tab = (typeof TABS)[number]['k']

const revenue = (os: Order[]) => os.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0)

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-[22px] bg-white p-5 shadow-card">
      <p className="text-[14px] text-muted">{label}</p>
      <p className="mt-1 font-display text-[21px] font-semibold sm:text-[26px] tabular-nums tracking-tight">{value}</p>
      {sub && <p className="mt-1 text-[13px] text-basil">{sub}</p>}
    </div>
  )
}

/* ─────────── Обзор ─────────── */
function Overview({ setTab }: { setTab: (t: Tab) => void }) {
  const orders = useShop((s) => s.orders)
  const products = useShop((s) => s.products)
  const days = useMemo(() => {
    const out: { label: string; sum: number; n: number }[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i)
      const key = d.toDateString()
      const os = orders.filter((o) => new Date(o.createdAt).toDateString() === key)
      out.push({ label: d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }), sum: revenue(os), n: os.length })
    }
    return out
  }, [orders])
  const max = Math.max(...days.map((d) => d.sum), 1)
  const week = days.slice(7), prev = days.slice(0, 7)
  const wSum = week.reduce((s, d) => s + d.sum, 0), pSum = prev.reduce((s, d) => s + d.sum, 0)
  const wN = week.reduce((s, d) => s + d.n, 0)
  const change = pSum ? Math.round(((wSum - pSum) / pSum) * 100) : 0
  const customers = new Set(orders.map((o) => o.customer.phone)).size
  const top = useMemo(() => {
    const m: Record<string, { name: string; img: string; qty: number; sum: number }> = {}
    orders.filter((o) => o.status !== 'cancelled').forEach((o) => o.lines.forEach((l) => {
      m[l.id] ??= { name: l.name, img: l.img, qty: 0, sum: 0 }
      m[l.id].qty += l.qty; m[l.id].sum += l.qty * l.price
    }))
    return Object.values(m).sort((a, b) => b.sum - a.sum).slice(0, 6)
  }, [orders])
  const topMax = top[0]?.sum ?? 1
  const lowStock = products.filter((p) => p.stock < 5).length
  const fresh = orders.filter((o) => o.status === 'new').length

  return (
    <div className="space-y-6">
      <h1 className="font-display text-[26px] font-semibold leading-tight sm:text-[32px]">
        {change >= 0 ? `Выручка за неделю выросла на ${change}%` : `Выручка за неделю ниже на ${-change}%`}
      </h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Выручка за 7 дней" value={tenge(wSum)} sub={`${change >= 0 ? '+' : ''}${change}% к прошлой неделе`} />
        <Stat label="Заказов за 7 дней" value={String(wN)} sub={`${fresh} ${plural(fresh, 'новый ждёт', 'новых ждут', 'новых ждут')} сборки`} />
        <Stat label="Средний чек" value={tenge(wN ? wSum / wN : 0)} />
        <Stat label="Клиентов" value={String(customers)} sub={lowStock ? `${lowStock} товаров заканчиваются` : undefined} />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="rounded-[24px] bg-white p-5 shadow-card sm:p-6">
          <h2 className="font-semibold">Выручка по дням</h2>
          <p className="text-[14px] text-muted">Последние 14 дней, без отменённых заказов</p>
          <div className="mt-6 flex h-56 items-end gap-1.5 sm:gap-2">
            {days.map((d, i) => (
              <div key={i} className="group flex h-full flex-1 flex-col items-center justify-end gap-2" title={`${d.label}: ${tenge(d.sum)}, ${d.n} зак.`}>
                <span className="hidden text-[11px] font-semibold tabular-nums opacity-0 transition group-hover:opacity-100 sm:block">{Math.round(d.sum / 1000)}к</span>
                <div className={cx('w-full rounded-t-lg transition-all', i >= 7 ? 'bg-basil' : 'bg-[#C9DCCB]', 'group-hover:bg-lime')} style={{ height: `${Math.max(2, (d.sum / max) * 100)}%` }} />
                <span className={cx('text-[11px] text-muted', i % 2 && 'hidden sm:block')}>{d.label.replace('.', '')}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-4 text-[13px] text-muted">
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-[#C9DCCB]" /> Прошлая неделя</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-basil" /> Эта неделя</span>
          </div>
        </div>
        <div className="rounded-[24px] bg-white p-5 shadow-card sm:p-6">
          <h2 className="font-semibold">Лидеры продаж</h2>
          <ul className="mt-4 space-y-3">
            {top.map((t) => (
              <li key={t.name} className="flex items-center gap-3">
                <img src={picSrc(t.img)} alt="" className="h-8 w-8 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2 text-[14px]"><span className="truncate">{t.name}</span><b className="tabular-nums">{tenge(t.sum)}</b></div>
                  <div className="mt-1 h-1.5 rounded-full bg-[#EFEEE7]"><div className="h-full rounded-full bg-basil" style={{ width: `${(t.sum / topMax) * 100}%` }} /></div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="rounded-[24px] bg-white p-5 shadow-card sm:p-6">
        <div className="flex items-center justify-between"><h2 className="font-semibold">Последние заказы</h2><button onClick={() => setTab('orders')} className="text-sm font-semibold text-basil hover:underline">Все заказы</button></div>
        <OrdersTable orders={orders.slice(0, 6)} />
      </div>
    </div>
  )
}

/* ─────────── Заказы ─────────── */
function OrdersTable({ orders }: { orders: Order[] }) {
  const setStatus = useShop((s) => s.setStatus)
  const toast = useUI((s) => s.toast)
  const [open, setOpen] = useState<string | null>(null)
  return (
    <div className="scroll mt-3">
      <table className="stack w-full text-left text-[14px]">
        <thead className="text-muted"><tr className="border-b border-line">
          <th className="py-2 pr-3 font-medium">Заказ</th><th className="py-2 pr-3 font-medium">Клиент</th><th className="py-2 pr-3 font-medium">Доставка</th><th className="py-2 pr-3 text-right font-medium">Сумма</th><th className="py-2 font-medium">Статус</th>
        </tr></thead>
        <tbody>
          {orders.map((o) => (
            <Fragment key={o.id}>
              <tr className="border-b border-line align-middle">
                <td data-l="Заказ" className="py-3 pr-3"><button onClick={() => setOpen(open === o.id ? null : o.id)} className="font-semibold text-basil hover:underline">№{o.id}</button><div className="text-[12px] text-muted">{fmtDate(o.createdAt)}</div></td>
                <td data-l="Клиент" className="py-3 pr-3">{o.customer.name}<div className="text-[12px] text-muted">{o.customer.phone}</div></td>
                <td data-l="Доставка" className="py-3 pr-3">{o.slot}<div className="text-[12px] text-muted">{o.customer.address}</div></td>
                <td data-l="Сумма" className="py-3 pr-3 text-right font-semibold tabular-nums">{tenge(o.total)}</td>
                <td data-l="Статус" className="py-3">
                  <select value={o.status} aria-label={`Статус заказа ${o.id}`} onChange={(e) => { const st = e.target.value as OrderStatus; setStatus(o.id, st).then(() => toast({ text: `№${o.id}: ${STATUS[st].label}` }), fail) }}
                    className={cx('h-9 rounded-full border-0 px-3 text-[13px] font-semibold outline-none focus:ring-2 focus:ring-basil', STATUS[o.status].tone)}>
                    {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </td>
              </tr>
              {open === o.id && (
                <tr className="border-b border-line bg-[#FAFAF6]"><td colSpan={5} className="p-4">
                  <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">{o.lines.map((l) => <li key={l.id} className="flex items-center gap-2"><img src={picSrc(l.id) || picSrc(l.img)} alt="" className="h-6 w-6 rounded object-cover" />{l.name} × {l.qty}<span className="ml-auto tabular-nums">{tenge(l.qty * l.price)}</span></li>)}</ul>
                  <p className="mt-2 text-muted">Адрес: {o.customer.address}{o.customer.apt ? `, кв. ${o.customer.apt}` : ''} • Оплата: {{ kaspi: 'Kaspi', card: 'картой курьеру', cash: 'наличными' }[o.payment]}{o.discount ? ` • Скидка ${tenge(o.discount)}` : ''} • Доставка {o.delivery ? tenge(o.delivery) : 'бесплатно'}</p>
                  {o.customer.comment && <p className="mt-1 text-muted">Комментарий: {o.customer.comment}</p>}
                </td></tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Orders() {
  const orders = useShop((s) => s.orders)
  const loadOrders = useShop((s) => s.loadOrders)
  const [busy, setBusy] = useState(false)
  const [f, setF] = useState<OrderStatus | 'all'>('all')
  const list = f === 'all' ? orders : orders.filter((o) => o.status === f)
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[28px] font-semibold">Заказы</h1>
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => { setBusy(true); loadOrders().catch(fail).finally(() => setBusy(false)) }}><RefreshCw size={16} className={busy ? 'animate-spin' : ''} /> Обновить</Button>
      </div>
      <div className="no-bar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4">
        {(['all', ...Object.keys(STATUS)] as const).map((k) => {
          const n = k === 'all' ? orders.length : orders.filter((o) => o.status === k).length
          return <button key={k} onClick={() => setF(k as OrderStatus | 'all')} className={cx('shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold', f === k ? 'bg-ink text-white' : 'bg-white shadow-card')}>{k === 'all' ? 'Все' : STATUS[k as OrderStatus].label} <span className="opacity-60">{n}</span></button>
        })}
      </div>
      <div className="mt-4 rounded-[24px] bg-white p-4 shadow-card sm:p-6">{list.length ? <OrdersTable orders={list} /> : <p className="p-6 text-center text-muted">{orders.length ? 'В этом статусе заказов нет.' : 'Заказов пока нет. Новые появятся здесь и придут в Telegram.'}</p>}</div>
    </div>
  )
}

/* ─────────── Товары ─────────── */
const EMPTY: Product = { id: '', name: '', cat: 'powder', img: '1f9fc', price: 0, unit: '1 шт', brand: '', rating: 5, reviews: 0, sold: 0, added: '', tags: ['new'], desc: '', stock: 50 }

function ProductEditor({ initial, onClose }: { initial: Product | null; onClose: () => void }) {
  const categories = useShop((s) => s.categories)
  const upsert = useShop((s) => s.upsertProduct)
  const toast = useUI((s) => s.toast)
  const [p, setP] = useState<Product>(initial ?? EMPTY)
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [imgErr, setImgErr] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const isNew = !initial?.id
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP({ ...p, [k]: v })

  const [busy, setBusy] = useState(false)
  const save = async () => {
    const e: Record<string, string> = {}
    if (p.name.trim().length < 2) e.name = 'Введите название'
    if (!(p.price > 0)) e.price = 'Цена должна быть больше нуля'
    if (p.oldPrice && p.oldPrice <= p.price) e.oldPrice = 'Старая цена должна быть выше новой'
    setErrs(e)
    if (Object.keys(e).length) return
    setBusy(true)
    try {
      await upsert({ ...p, name: p.name.trim(), id: p.id || uid('n'), added: p.added || new Date().toISOString(), oldPrice: p.oldPrice || undefined })
      toast({ text: isNew ? 'Товар добавлен в каталог' : 'Изменения сохранены' })
      onClose()
    } catch (err) { fail(err) } finally { setBusy(false) }
  }

  return (
    <div className="p-6 sm:p-8">
      <h2 className="font-display text-xl font-semibold">{isNew ? 'Новый товар' : 'Редактирование товара'}</h2>
      <div className="mt-6 flex items-center gap-4">
        <div className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl" style={{ background: categories.find((c) => c.id === p.cat)?.tint }}>
          <img src={p.photo || imgSrc(p.img)} alt="" className={p.photo ? "h-24 w-24 rounded-2xl object-cover" : "h-16 w-16 object-contain"} />
        </div>
        <div>
          <input ref={file} type="file" accept="image/*" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return
            try { const src = await fileToImage(f); setP((x) => ({ ...x, img: src, photo: src })); setImgErr('') } catch (err) { setImgErr((err as Error).message) }
            e.target.value = ''
          }} />
          <Button variant="ghost" size="sm" onClick={() => file.current?.click()}><ImagePlus size={16} /> Загрузить фото</Button>
          <p className="mt-1.5 text-[13px] text-muted">JPG, PNG или WebP. Лучше на белом фоне.</p>
          {imgErr && <p className="text-[13px] text-tomato">{imgErr}</p>}
        </div>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Название" error={errs.name}><input value={p.name} onChange={(e) => set('name', e.target.value)} className={inputCls(errs.name)} placeholder="Например, Сыр Маасдам" /></Field></div>
        <Field label="Категория">
          <select value={p.cat} onChange={(e) => set('cat', e.target.value as CategoryId)} className={inputCls()}>
            {categories.filter((c) => c.id !== 'baby').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Производитель"><input value={p.brand} onChange={(e) => set('brand', e.target.value)} className={inputCls()} /></Field>
        <Field label="Цена, ₸" error={errs.price}><input type="number" inputMode="numeric" value={p.price || ''} onChange={(e) => set('price', +e.target.value)} className={inputCls(errs.price)} /></Field>
        <Field label="Цена до скидки, ₸" error={errs.oldPrice} hint={p.oldPrice && p.oldPrice > p.price ? `Скидка ${pct(p.price, p.oldPrice)}%` : 'Оставьте пустым, если скидки нет'}>
          <input type="number" inputMode="numeric" value={p.oldPrice ?? ''} onChange={(e) => set('oldPrice', e.target.value ? +e.target.value : undefined)} className={inputCls(errs.oldPrice)} />
        </Field>
        <div className="sm:col-span-2"><Field label="Ссылка на фото" hint="Можно не заполнять, если загрузили фото выше."><input value={p.photo?.startsWith('data:') ? '' : p.photo ?? ''} onChange={(e) => set('photo', e.target.value.trim() || undefined)} placeholder="https://images.pexels.com/photos/…" className={inputCls()} /></Field></div>
        <Field label="Вес или объём"><input value={p.unit} onChange={(e) => set('unit', e.target.value)} className={inputCls()} placeholder="500 г" /></Field>
        <Field label="Остаток, шт." hint="0 — «нет в наличии», товар нельзя купить"><input type="number" inputMode="numeric" value={p.stock} onChange={(e) => set('stock', Math.max(0, +e.target.value))} className={inputCls()} /></Field>
        <div className="sm:col-span-2"><Field label="Описание"><textarea rows={3} value={p.desc} onChange={(e) => set('desc', e.target.value)} className={cx(inputCls(), 'h-auto py-3')} /></Field></div>
        <div className="flex flex-wrap gap-4 sm:col-span-2">
          {[['new', 'Метка «Новинка»'], ['kids', 'Подходит для детей']].map(([t, l]) => (
            <label key={t} className="flex items-center gap-2 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-[#2F6F61]" checked={p.tags.includes(t)} onChange={(e) => set('tags', e.target.checked ? [...p.tags, t] : p.tags.filter((x) => x !== t))} />{l}</label>
          ))}
        </div>
      </div>
      <div className="mt-8 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Отмена</Button>
        <Button onClick={save} disabled={busy}>{busy ? 'Сохраняю…' : isNew ? 'Добавить товар' : 'Сохранить'}</Button>
      </div>
    </div>
  )
}

function Products() {
  const products = useShop((s) => s.products)
  const categories = useShop((s) => s.categories)
  const del = useShop((s) => s.deleteProduct)
  const upsert = useShop((s) => s.upsertProduct)
  const toast = useUI((s) => s.toast)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [edit, setEdit] = useState<Product | null | 'new'>(null)
  const [confirm, setConfirm] = useState<Product | null>(null)
  const list = products.filter((p) => (cat === 'all' || inCat(p, cat)) && (!q || norm(p.name).includes(norm(q))))

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[28px] font-semibold">Товары <span className="text-muted">{products.length}</span></h1>
        <Button onClick={() => setEdit('new')}><Plus size={18} /> Добавить товар</Button>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по названию" aria-label="Поиск товара" className={cx(inputCls(), 'pl-11')} /></div>
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Категория" className={cx(inputCls(), 'sm:w-64')}>
          <option value="all">Все категории</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="mt-4 rounded-[24px] bg-white p-2 shadow-card sm:p-4">
        <ul className="divide-y divide-line">
          {list.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 p-2 sm:flex-nowrap">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl" style={{ background: categories.find((c) => c.id === p.cat)?.tint }}><img src={p.photo || imgSrc(p.img)} alt="" className={p.photo ? "h-12 w-12 rounded-xl object-cover" : "h-8 w-8 object-contain"} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{p.name}</p>
                <p className="text-[13px] text-muted">{categories.find((c) => c.id === p.cat)?.short} • {p.unit} • {p.brand || 'без бренда'}</p>
              </div>
              <div className="w-24 text-right">
                <p className={cx('font-semibold tabular-nums', p.oldPrice && 'text-tomato')}>{tenge(p.price)}</p>
                {p.oldPrice && <p className="text-[12px] text-muted line-through tabular-nums">{tenge(p.oldPrice)}</p>}
              </div>
              <button onClick={() => upsert({ ...p, stock: p.stock > 0 ? 0 : 100 }).then(() => toast({ text: p.stock > 0 ? 'Отмечено: нет в наличии' : 'Снова в наличии' }), fail)} title="Нажмите, чтобы переключить" className={cx('w-28 shrink-0 rounded-full px-2 py-1 text-[12px] font-semibold', p.stock > 0 ? 'bg-basil-soft text-basil-deep' : 'bg-[#FDECE6] text-tomato')}>{p.stock > 0 ? 'В наличии' : 'Нет в наличии'}</button>
              <div className="ml-auto flex gap-1">
                <button aria-label={`Изменить ${p.name}`} onClick={() => setEdit(p)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-[#F1F0E9]"><Pencil size={17} /></button>
                <button aria-label={`Удалить ${p.name}`} onClick={() => setConfirm(p)} className="grid h-10 w-10 place-items-center rounded-full text-tomato hover:bg-[#FDECE6]"><Trash2 size={17} /></button>
              </div>
            </li>
          ))}
          {!list.length && <li className="p-8 text-center text-muted">Ничего не найдено. Измените запрос или категорию.</li>}
        </ul>
      </div>

      <Modal open={edit !== null} onClose={() => setEdit(null)} label="Редактор товара">
        {edit !== null && <ProductEditor key={edit === 'new' ? 'new' : edit.id} initial={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
      </Modal>
      <Modal open={!!confirm} onClose={() => setConfirm(null)} label="Удаление товара">
        {confirm && (
          <div className="p-7">
            <h2 className="font-display text-xl font-semibold">Удалить «{confirm.name}»?</h2>
            <p className="mt-2 text-muted">Товар исчезнет из каталога и корзин покупателей. Заказы, где он уже есть, сохранятся.</p>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirm(null)}>Отмена</Button>
              <Button variant="danger" onClick={() => { const p = confirm; setConfirm(null); del(p.id).then(() => toast({ text: 'Товар удалён', action: { label: 'Вернуть', run: () => { upsert(p).catch(fail) } } }), fail) }}>Удалить</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

/* ─────────── Клиенты ─────────── */
function Customers() {
  const orders = useShop((s) => s.orders)
  const rows = useMemo(() => {
    const m: Record<string, { name: string; phone: string; n: number; sum: number; last: string; address: string }> = {}
    orders.forEach((o) => {
      const k = o.customer.phone
      m[k] ??= { name: o.customer.name, phone: k, n: 0, sum: 0, last: o.createdAt, address: o.customer.address }
      m[k].n++; if (o.status !== 'cancelled') m[k].sum += o.total
      if (o.createdAt > m[k].last) m[k].last = o.createdAt
    })
    return Object.values(m).sort((a, b) => b.sum - a.sum)
  }, [orders])
  return (
    <div>
      <h1 className="font-display text-[28px] font-semibold">Клиенты <span className="text-muted">{rows.length}</span></h1>
      <div className="scroll mt-4 rounded-[24px] bg-white p-4 shadow-card sm:p-6">
        <table className="stack w-full text-left text-[14px]">
          <thead className="text-muted"><tr className="border-b border-line"><th className="py-2 pr-3 font-medium">Клиент</th><th className="py-2 pr-3 font-medium">Адрес</th><th className="py-2 pr-3 text-right font-medium">Заказов</th><th className="py-2 pr-3 text-right font-medium">Покупок на</th><th className="py-2 font-medium">Последний заказ</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.phone} className="border-b border-line">
              <td data-l="Клиент" className="py-3 pr-3"><b className="font-semibold">{r.name}</b><div className="text-[12px] text-muted">{r.phone}</div></td>
              <td data-l="Адрес" className="py-3 pr-3">{r.address}</td>
              <td data-l="Заказов" className="py-3 pr-3 text-right tabular-nums">{r.n}</td>
              <td data-l="Покупок на" className="py-3 pr-3 text-right font-semibold tabular-nums">{tenge(r.sum)}</td>
              <td data-l="Последний" className="py-3">{fmtDate(r.last)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  )
}

/* ─────────── Категории ─────────── */
function Categories() {
  const categories = useShop((s) => s.categories)
  const products = useShop((s) => s.products)
  const update = useShop((s) => s.updateCategory)
  const toast = useUI((s) => s.toast)
  return (
    <div>
      <h1 className="font-display text-[28px] font-semibold">Категории</h1>
      <p className="mt-1 text-muted">Название и цвет плитки меняются на сайте сразу.</p>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {categories.map((c) => (
          <div key={c.id} className="flex items-center gap-3 rounded-[22px] bg-white p-4 shadow-card">
            <label className="relative grid h-14 w-14 shrink-0 cursor-pointer place-items-center rounded-2xl" style={{ background: c.tint }} title="Цвет плитки">
              <img src={picSrc(c.img)} alt="" className="h-14 w-14 rounded-2xl object-cover" />
              <input type="color" value={c.tint} aria-label={`Цвет категории ${c.name}`} onChange={(e) => update({ ...c, tint: e.target.value }).catch(fail)} className="absolute inset-0 cursor-pointer opacity-0" />
            </label>
            <div className="min-w-0 flex-1">
              <input defaultValue={c.name} aria-label="Название категории" onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== c.name) { update({ ...c, name: v }).then(() => toast({ text: 'Категория переименована' }), fail) } }} className="w-full rounded-lg bg-transparent px-1 py-1 font-semibold outline-none focus:bg-[#F6F5EF]" />
              <p className="px-1 text-[13px] text-muted">{products.filter((p) => inCat(p, c.id)).length} товаров</p>
            </div>
            <a href={`#catalog-${c.id}`} className="text-sm font-semibold text-basil hover:underline">На сайте</a>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─────────── Скидки ─────────── */
function Discounts() {
  const products = useShop((s) => s.products)
  const categories = useShop((s) => s.categories)
  const upsertMany = useShop((s) => s.upsertMany)
  const toast = useUI((s) => s.toast)
  const [cat, setCat] = useState<string>('powder')
  const [val, setVal] = useState(15)
  const target = products.filter((p) => cat === 'all' || inCat(p, cat))
  const apply = () => {
    const next = target.map((p) => {
      const base = p.oldPrice ?? p.price
      return { ...p, oldPrice: base, price: Math.round((base * (1 - val / 100)) / 10) * 10 }
    })
    upsertMany(next).then(() => toast({ text: `Скидка ${val}% на ${target.length} ${plural(target.length, 'товар', 'товара', 'товаров')}` }), fail)
  }
  const remove = () => {
    const next = target.filter((p) => p.oldPrice).map((p) => ({ ...p, price: p.oldPrice!, oldPrice: undefined }))
    upsertMany(next).then(() => toast({ text: 'Скидки сняты' }), fail)
  }
  const active = products.filter((p) => p.oldPrice)
  return (
    <div>
      <h1 className="font-display text-[28px] font-semibold">Скидки</h1>
      <div className="mt-4 rounded-[24px] bg-white p-5 shadow-card sm:p-7">
        <h2 className="font-semibold">Скидка на категорию</h2>
        <p className="text-[14px] text-muted">Новая цена считается от цены до скидки и округляется до 10 ₸.</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
          <Field label="Категория">
            <select value={cat} onChange={(e) => setCat(e.target.value)} className={inputCls()}>
              <option value="all">Весь каталог</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label={`Размер скидки: ${val}%`}>
            <input type="range" min={5} max={50} step={5} value={val} onChange={(e) => setVal(+e.target.value)} className="h-12 w-full accent-[#2F6F61]" />
          </Field>
          <Button onClick={apply}>Применить к {target.length}</Button>
          <Button variant="ghost" onClick={remove}><RotateCcw size={16} /> Снять скидки</Button>
        </div>
      </div>
      <h2 className="mt-8 font-semibold">Сейчас со скидкой: {active.length}</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {active.map((p) => (
          <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-card">
            <img src={p.photo || imgSrc(p.img)} alt="" className="h-9 w-9 rounded-lg object-cover" />
            <span className="min-w-0 flex-1 truncate text-[14px]">{p.name}</span>
            <span className="rounded-full bg-tomato px-2 py-0.5 text-[12px] font-bold text-white">−{pct(p.price, p.oldPrice)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─────────── Вход ─────────── */
function Login({ onIn }: { onIn: () => void }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pw) return setErr('Введите пароль')
    setBusy(true); setErr('')
    try { const { token } = await api.login(pw); auth.set(token); onIn() }
    catch (e) { setErr((e as Error).message) }
    finally { setBusy(false) }
  }
  return (
    <div className="grid min-h-screen place-items-center bg-[#F3F2EC] px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-[28px] bg-white p-7 shadow-card">
        <Logo />
        <h1 className="mt-6 flex items-center gap-2 font-display text-xl font-semibold"><Lock size={19} /> Вход в управление</h1>
        <p className="mt-1 text-[14px] text-muted">Только для владельца магазина.</p>
        <div className="mt-5">
          <Field label="Пароль" error={err}>
            <input type="password" autoFocus autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className={inputCls(err)} />
          </Field>
        </div>
        <Button type="submit" disabled={busy} className="mt-5 w-full">{busy ? 'Проверяю…' : 'Войти'}</Button>
        <a href="#home" className="mt-4 block text-center text-[14px] text-muted hover:text-ink">Вернуться на сайт</a>
      </form>
    </div>
  )
}

function TelegramStatus() {
  const [t, setT] = useState<{ enabled: boolean; chats: number; bot: string | null } | null>(null)
  useEffect(() => { if (online) api.telegram().then(setT, () => {}) }, [])
  if (!t) return null
  return (
    <div className="mt-4 rounded-xl bg-white/10 p-3 text-[13px] leading-snug text-white/80">
      <p className="flex items-center gap-1.5 font-semibold text-white"><Send size={14} /> Telegram</p>
      {!t.enabled ? <p className="mt-1">Бот не подключён.</p>
        : t.chats ? <p className="mt-1">Заказы приходят в {t.chats} {plural(t.chats, 'чат', 'чата', 'чатов')}{t.bot ? ` от @${t.bot}` : ''}.</p>
        : <p className="mt-1">Напишите боту {t.bot ? `@${t.bot}` : ''} пароль от админки — и заказы начнут приходить вам.</p>}
    </div>
  )
}

/* ─────────── Оболочка админки ─────────── */
export default function Admin({ tab: initial }: { tab?: string }) {
  const [tab, setTab] = useState<Tab>((TABS.find((t) => t.k === initial)?.k ?? 'overview') as Tab)
  const loaded = useShop((s) => s.loaded)
  const loadOrders = useShop((s) => s.loadOrders)
  const [signed, setSigned] = useState(() => !!auth.get())
  const [ready, setReady] = useState(false)
  const newCount = useShop((s) => s.orders.filter((o) => o.status === 'new').length)
  const pick = (t: Tab) => { setTab(t); history.replaceState(null, '', '#admin-' + t); window.scrollTo({ top: 0 }) }

  useEffect(() => {
    if (!loaded || !online || !signed) return
    loadOrders().then(() => setReady(true), (e) => { if (!auth.get()) setSigned(false); else { fail(e); setReady(true) } })
    if (!online) return
    const t = setInterval(() => { if (document.visibilityState === 'visible') loadOrders().catch(() => {}) }, 30000)
    return () => clearInterval(t)
  }, [loaded, signed, loadOrders])

  if (!loaded) return <div className="grid min-h-screen place-items-center bg-[#F3F2EC] text-muted">Загрузка…</div>
  if (!online) return (
    <div className="grid min-h-screen place-items-center bg-[#F3F2EC] px-4">
      <div className="w-full max-w-sm rounded-[28px] bg-white p-7 text-center shadow-card">
        <Logo />
        <h1 className="mt-6 font-display text-xl font-semibold">Сервер не отвечает</h1>
        <p className="mt-2 text-[15px] text-muted">Без сервера управление недоступно. Обновите страницу через минуту.</p>
        <Button className="mt-5 w-full" onClick={() => location.reload()}>Обновить</Button>
      </div>
    </div>
  )
  if (!signed) return <Login onIn={() => setSigned(true)} />

  return (
    <div className="min-h-screen bg-[#F3F2EC]">
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="sticky top-0 z-30 bg-basil-deep text-white lg:h-screen">
          <div className="flex items-center justify-between gap-2 px-4 py-4 lg:flex-col lg:items-start lg:px-5 lg:py-6">
            <a href="#home" className="flex items-center gap-2 text-[14px] text-white/70 hover:text-white"><ArrowLeft size={16} /> На сайт</a>
            <p className="font-display text-lg font-semibold">Управление</p>
          </div>
          <nav className="no-bar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3">
            {TABS.map(({ k, label, icon: Icon }) => (
              <button key={k} onClick={() => pick(k)} className={cx('flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition', tab === k ? 'bg-lime text-white' : 'text-white/80 hover:bg-white/10')}>
                <Icon size={18} /> {label}
                {k === 'orders' && newCount > 0 && <span className="ml-auto rounded-full bg-tomato px-1.5 text-[12px] font-bold text-white">{newCount}</span>}
              </button>
            ))}
            {online && <button onClick={() => { auth.set(null); setSigned(false) }} className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium text-white/60 hover:bg-white/10 lg:hidden"><LogOut size={18} /> Выйти</button>}
          </nav>
          <div className="hidden px-5 pt-4 lg:block">
            {online ? <>
              <TelegramStatus />
              <button onClick={() => { auth.set(null); setSigned(false) }} className="mt-4 flex items-center gap-2 text-[13px] text-white/60 hover:text-white"><LogOut size={14} /> Выйти</button>
            </> : <p className="text-[12px] leading-relaxed text-white/55">Сервер не подключён: правки и заказы видны только в этом браузере.</p>}
          </div>
        </aside>
        <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-8">
          {!ready ? <p className="text-muted">Загружаю заказы…</p> : <>
            {tab === 'overview' && <Overview setTab={pick} />}
            {tab === 'products' && <Products />}
            {tab === 'orders' && <Orders />}
            {tab === 'customers' && <Customers />}
            {tab === 'categories' && <Categories />}
            {tab === 'discounts' && <Discounts />}
          </>}
        </main>
      </div>
    </div>
  )
}
