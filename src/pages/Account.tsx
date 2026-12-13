import { useState } from 'react'
import { Check, ChevronDown, LogOut, Package, RotateCcw } from 'lucide-react'
import { STATUS, type Order, useCart, useFav, useShop, useUI, useUser } from '../store'
import { go } from '../lib/router'
import { cx, fmtDate, imgSrc, plural, tenge } from '../lib/util'
import { Button, Empty, Field, inputCls } from '../components/ui'
import { Grid, ProductCard } from '../components/ProductCard'

const PAY_LABEL = { kaspi: 'Kaspi', card: 'Картой курьеру', cash: 'Наличными' }
const STEPS = ['new', 'assembling', 'delivering', 'done'] as const

export function StatusTrack({ status }: { status: Order['status'] }) {
  if (status === 'cancelled') return <p className="rounded-2xl bg-stone-100 p-3 text-sm">Заказ отменён</p>
  const at = STEPS.indexOf(status)
  const names = ['Принят', 'Собираем', 'В пути', 'Доставлен']
  return (
    <ol className="grid grid-cols-4 gap-1">
      {names.map((n, i) => (
        <li key={n} className="text-center">
          <div className={cx('h-1.5 rounded-full', i <= at ? 'bg-basil' : 'bg-[#E7E6DE]')} />
          <span className={cx('mt-2 block text-[12px] sm:text-[13px]', i <= at ? 'font-semibold text-ink' : 'text-muted')}>{n}</span>
        </li>
      ))}
    </ol>
  )
}

/* ─────────── Подтверждение заказа ─────────── */
export function OrderDone({ id }: { id: string }) {
  const order = useShop((s) => s.orders.find((o) => o.id === id))
  if (!order) return <Empty img="1f4e6" title="Заказ не найден" text="Возможно, ссылка устарела. Все ваши заказы — в личном кабинете." action={<a href="#account"><Button>Мои заказы</Button></a>} />
  return (
    <div className="mx-auto max-w-2xl px-4 pt-10 sm:px-6">
      <div className="rounded-[32px] bg-white p-6 text-center shadow-card sm:p-10">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-lime animate-pop">
          <Check size={40} strokeWidth={3} className="text-basil-deep" />
        </div>
        <h1 className="mt-6 font-display text-[28px] font-semibold leading-tight sm:text-[34px]">Заказ принят!</h1>
        <p className="mt-2 text-muted">Номер заказа <b className="text-ink">№{order.id}</b>. Мы пришлём SMS, когда курьер выедет.</p>
        <div className="mt-8 text-left"><StatusTrack status={order.status} /></div>
        <dl className="mt-8 grid gap-3 rounded-3xl bg-[#F6F5EF] p-5 text-left text-[15px] sm:grid-cols-2">
          <div><dt className="text-muted">Доставка</dt><dd className="font-semibold">{order.slot}</dd></div>
          <div><dt className="text-muted">Адрес</dt><dd className="font-semibold">{order.customer.address}{order.customer.apt ? `, ${order.customer.apt}` : ''}</dd></div>
          <div><dt className="text-muted">Оплата</dt><dd className="font-semibold">{PAY_LABEL[order.payment]}</dd></div>
          <div><dt className="text-muted">Сумма</dt><dd className="font-semibold">{tenge(order.total)}</dd></div>
        </dl>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {order.lines.map((l) => <span key={l.id} className="grid h-12 w-12 place-items-center rounded-xl bg-[#F4F3EC]" title={`${l.name} × ${l.qty}`}><img src={imgSrc(l.img)} alt={l.name} className="h-8 w-8" /></span>)}
        </div>
        <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
          <a href="#account"><Button variant="ghost" size="lg" className="w-full">Мои заказы</Button></a>
          <a href="#catalog"><Button size="lg" className="w-full">Продолжить покупки</Button></a>
        </div>
      </div>
    </div>
  )
}

/* ─────────── Избранное ─────────── */
export function Favorites() {
  const ids = useFav((s) => s.ids)
  const products = useShop((s) => s.products)
  const add = useCart((s) => s.add)
  const toast = useUI((s) => s.toast)
  const list = ids.map((id) => products.find((p) => p.id === id)).filter(Boolean) as typeof products
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 sm:px-6 sm:pt-10">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-semibold sm:text-[36px]">Избранное</h1>
          {list.length > 0 && <p className="mt-1 text-muted">{list.length} {plural(list.length, 'товар', 'товара', 'товаров')}</p>}
        </div>
        {list.length > 0 && <Button onClick={() => { list.filter((p) => p.stock > 0).forEach((p) => add(p.id)); toast({ text: 'Всё избранное в корзине' }); useUI.getState().pulse() }}>Всё в корзину</Button>}
      </div>
      {list.length ? <Grid>{list.map((p) => <ProductCard key={p.id} p={p} />)}</Grid> : (
        <Empty img="1f496" title="Здесь будут любимые продукты" text="Нажимайте на сердечко у товара — так их будет проще найти в следующий раз." action={<a href="#catalog"><Button>Выбрать продукты</Button></a>} />
      )}
    </div>
  )
}

/* ─────────── Личный кабинет ─────────── */
function SignIn() {
  const signIn = useUser((s) => s.signIn)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('+7 ')
  const [err, setErr] = useState('')
  return (
    <div className="mx-auto max-w-md px-4 pt-10">
      <div className="rounded-[32px] bg-white p-7 shadow-card">
        <img src={imgSrc('1f44b')} alt="" className="h-14 w-14" />
        <h1 className="mt-4 font-display text-[26px] font-semibold">Вход в кабинет</h1>
        <p className="mt-1 text-muted">Здесь история заказов, адреса и избранное.</p>
        <form className="mt-6 space-y-4" onSubmit={(e) => {
          e.preventDefault()
          if (name.trim().length < 2) return setErr('Введите имя')
          if (phone.replace(/\D/g, '').length !== 11) return setErr('Номер должен содержать 11 цифр')
          signIn({ name: name.trim(), phone, address: '', apt: '' })
        }}>
          <Field label="Имя"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Жавохир" className={inputCls()} autoComplete="name" /></Field>
          <Field label="Телефон"><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls()} autoComplete="tel" /></Field>
          {err && <p className="text-[14px] text-tomato">{err}</p>}
          <Button size="lg" className="w-full" type="submit">Войти</Button>
          <p className="text-center text-[13px] text-muted">В демо вход без SMS. Подтверждение кодом подключается на сервере (POST /api/auth/otp).</p>
        </form>
      </div>
    </div>
  )
}

function OrderRow({ o }: { o: Order }) {
  const [open, setOpen] = useState(false)
  const add = useCart((s) => s.add)
  const products = useShop((s) => s.products)
  const { toast, setCart } = useUI()
  const repeat = () => {
    let n = 0
    o.lines.forEach((l) => { if (products.some((p) => p.id === l.id && p.stock > 0)) { add(l.id, l.qty); n++ } })
    toast({ text: n ? 'Товары из заказа в корзине' : 'Этих товаров уже нет в наличии', tone: n ? 'ok' : 'err' })
    if (n) setCart(true)
  }
  return (
    <li className="rounded-[24px] bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold">Заказ №{o.id}</p>
          <p className="text-[14px] text-muted">{fmtDate(o.createdAt)}</p>
        </div>
        <span className={cx('rounded-full px-3 py-1 text-[13px] font-semibold', STATUS[o.status].tone)}>{STATUS[o.status].label}</span>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <div className="flex -space-x-2">
          {o.lines.slice(0, 5).map((l) => <span key={l.id} className="grid h-11 w-11 place-items-center rounded-full bg-[#F4F3EC] ring-2 ring-white"><img src={imgSrc(l.img)} alt="" className="h-7 w-7" /></span>)}
        </div>
        {o.lines.length > 5 && <span className="text-sm text-muted">+{o.lines.length - 5}</span>}
        <span className="ml-auto text-lg font-bold tabular-nums">{tenge(o.total)}</span>
      </div>
      {open && (
        <div className="mt-4 space-y-4 animate-rise">
          <StatusTrack status={o.status} />
          <ul className="divide-y divide-line text-[15px]">
            {o.lines.map((l) => <li key={l.id} className="flex justify-between gap-3 py-2"><span>{l.name} <span className="text-muted">× {l.qty}</span></span><span className="tabular-nums">{tenge(l.price * l.qty)}</span></li>)}
          </ul>
          <p className="text-[14px] text-muted">{o.slot}. {o.customer.address}. Оплата: {PAY_LABEL[o.payment]}.</p>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="ghost" size="sm" onClick={() => setOpen(!open)}>{open ? 'Скрыть' : 'Подробнее'} <ChevronDown size={15} className={cx('transition', open && 'rotate-180')} /></Button>
        <Button size="sm" onClick={repeat}><RotateCcw size={15} /> Повторить заказ</Button>
      </div>
    </li>
  )
}

export default function Account() {
  const { profile, update, signOut } = useUser()
  const orders = useShop((s) => s.orders).filter((o) => o.mine)
  const toast = useUI((s) => s.toast)
  const [tab, setTab] = useState<'orders' | 'profile'>('orders')
  const [draft, setDraft] = useState(profile)
  if (!profile) return <SignIn />
  const spent = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0)

  return (
    <div className="mx-auto max-w-[980px] px-4 pt-6 sm:px-6 sm:pt-10">
      <div className="flex flex-wrap items-center gap-4 rounded-[32px] bg-basil-deep p-6 text-white sm:p-8">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-lime font-display text-2xl font-semibold text-basil-deep">{profile.name.slice(0, 1).toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[24px] font-semibold sm:text-[30px]">Привет, {profile.name}!</h1>
          <p className="text-white/70">{profile.phone}</p>
        </div>
        <div className="flex gap-6 text-sm">
          <div><p className="font-display text-2xl font-semibold text-lime">{orders.length}</p><p className="text-white/70">{plural(orders.length, 'заказ', 'заказа', 'заказов')}</p></div>
          <div><p className="font-display text-2xl font-semibold text-lime">{tenge(spent)}</p><p className="text-white/70">всего покупок</p></div>
        </div>
      </div>

      <div className="mt-6 flex gap-2">
        {([['orders', 'Мои заказы'], ['profile', 'Профиль и адрес']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cx('rounded-full px-5 py-2.5 text-[15px] font-semibold transition', tab === k ? 'bg-ink text-white' : 'bg-white shadow-card hover:bg-[#F1F0E9]')}>{l}</button>
        ))}
        <a href="#favorites" className="rounded-full bg-white px-5 py-2.5 text-[15px] font-semibold shadow-card hover:bg-[#F1F0E9]">Избранное</a>
      </div>

      {tab === 'orders' ? (
        orders.length ? <ul className="mt-6 space-y-3">{orders.map((o) => <OrderRow key={o.id} o={o} />)}</ul> : (
          <Empty img="1f4e6" title="Заказов пока нет" text="Первый заказ — со скидкой 10% по промокоду СОЧНО10." action={<Button onClick={() => go('catalog')}><Package size={18} /> За покупками</Button>} />
        )
      ) : (
        <form className="mt-6 space-y-4 rounded-[28px] bg-white p-6 shadow-card sm:p-8" onSubmit={(e) => { e.preventDefault(); if (draft) { update(draft); toast({ text: 'Профиль сохранён' }) } }}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Имя"><input value={draft?.name ?? ''} onChange={(e) => setDraft({ ...draft!, name: e.target.value })} className={inputCls()} /></Field>
            <Field label="Телефон"><input value={draft?.phone ?? ''} onChange={(e) => setDraft({ ...draft!, phone: e.target.value })} className={inputCls()} /></Field>
            <Field label="Адрес доставки"><input value={draft?.address ?? ''} onChange={(e) => setDraft({ ...draft!, address: e.target.value })} placeholder="пр. Абая, 150" className={inputCls()} /></Field>
            <Field label="Квартира, подъезд"><input value={draft?.apt ?? ''} onChange={(e) => setDraft({ ...draft!, apt: e.target.value })} className={inputCls()} /></Field>
          </div>
          <div className="flex flex-wrap justify-between gap-2 pt-2">
            <Button type="submit">Сохранить изменения</Button>
            <Button type="button" variant="ghost" onClick={() => { signOut(); toast({ text: 'Вы вышли из кабинета' }) }}><LogOut size={17} /> Выйти</Button>
          </div>
        </form>
      )}

      <section className="mt-12">
        <h2 className="mb-4 font-display text-[22px] font-semibold">Часто покупаете</h2>
        <FrequentlyBought />
      </section>
    </div>
  )
}

function FrequentlyBought() {
  const orders = useShop((s) => s.orders).filter((o) => o.mine)
  const products = useShop((s) => s.products)
  const count: Record<string, number> = {}
  orders.forEach((o) => o.lines.forEach((l) => (count[l.id] = (count[l.id] ?? 0) + l.qty)))
  let list = Object.entries(count).sort((a, b) => b[1] - a[1]).map(([id]) => products.find((p) => p.id === id)).filter(Boolean) as typeof products
  if (list.length < 4) list = [...list, ...products.filter((p) => !list.includes(p)).sort((a, b) => b.sold - a.sold)].slice(0, 4)
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{list.slice(0, 4).map((p) => <ProductCard key={p.id} p={p} />)}</div>
}
