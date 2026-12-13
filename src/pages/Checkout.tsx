import { useEffect, useMemo, useState } from 'react'
import { Banknote, CreditCard, Loader2, Lock, MapPin, Smartphone, Zap } from 'lucide-react'
import { type Order, useCart, useCartTotals, useShop, useUI, useUser } from '../store'
import { submitOrder } from '../lib/api'
import { go } from '../lib/router'
import { cx, tenge } from '../lib/util'
import { Button, Empty, Field, Photo, inputCls } from '../components/ui'
import { FreeDeliveryBar } from '../components/Overlays'

/** Слоты доставки: ближайшие на сегодня и весь завтрашний день. */
function buildSlots() {
  const now = new Date()
  const today: string[] = []
  for (let h = Math.max(9, now.getHours() + 2); h < 23; h++) today.push(`${h}:00–${h + 1}:00`)
  const tomorrow: string[] = []
  for (let h = 8; h < 23; h += 1) tomorrow.push(`${h}:00–${h + 1}:00`)
  return { today, tomorrow }
}

const PAY = [
  { k: 'kaspi', label: 'Kaspi', sub: 'Счёт придёт в приложение Kaspi.kz', icon: Smartphone },
  { k: 'card', label: 'Картой курьеру', sub: 'Терминал у курьера', icon: CreditCard },
  { k: 'cash', label: 'Наличными', sub: 'Курьер привезёт сдачу', icon: Banknote },
] as const

const formatPhone = (v: string) => {
  let d = v.replace(/\D/g, '')
  if (d.startsWith('8')) d = '7' + d.slice(1)
  if (!d.startsWith('7')) d = '7' + d
  d = d.slice(0, 11)
  const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)].filter(Boolean)
  return '+7' + (p.length ? ' ' + p.join(' ') : '')
}

export default function Checkout() {
  const totals = useCartTotals()
  const clear = useCart((s) => s.clear)
  const addOrder = useShop((s) => s.addOrder)
  const toast = useUI((s) => s.toast)
  const { profile, signIn } = useUser()
  const slots = useMemo(buildSlots, [])

  const [form, setForm] = useState({ name: profile?.name ?? '', phone: profile?.phone ?? '', address: profile?.address ?? '', apt: profile?.apt ?? '', comment: '' })
  const [day, setDay] = useState<'asap' | 'today' | 'tomorrow'>('asap')
  const [slot, setSlot] = useState('')
  const [pay, setPay] = useState<(typeof PAY)[number]['k']>('kaspi')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [netErr, setNetErr] = useState('')

  useEffect(() => { if (day !== 'asap') setSlot((day === 'today' ? slots.today : slots.tomorrow)[0] ?? '') }, [day, slots])

  if (totals.count === 0) {
    return <Empty img="1f9fa" title="В корзине пусто" text="Добавьте продукты, а потом вернитесь к оформлению." action={<a href="#catalog"><Button>В каталог</Button></a>} />
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [k]: k === 'phone' ? formatPhone(e.target.value) : e.target.value })
    if (errors[k]) setErrors({ ...errors, [k]: '' })
  }

  const validate = () => {
    const e: Record<string, string> = {}
    if (form.name.trim().length < 2) e.name = 'Как к вам обращаться курьеру?'
    if (form.phone.replace(/\D/g, '').length !== 11) e.phone = 'Нужен номер из 11 цифр, например +7 701 234 56 78'
    if (form.address.trim().length < 5) e.address = 'Укажите улицу и дом'
    if (day !== 'asap' && !slot) e.slot = 'Выберите время'
    setErrors(e)
    if (Object.keys(e).length) document.getElementById(`f-${Object.keys(e)[0]}`)?.focus()
    return !Object.keys(e).length
  }

  const place = async () => {
    if (!validate()) return
    setBusy(true); setNetErr('')
    const order: Order = {
      id: 'S' + (10481 + Math.floor(Math.random() * 8000)),
      createdAt: new Date().toISOString(),
      lines: totals.lines.map(({ p, qty }) => ({ id: p.id, name: p.name, img: p.img, price: p.price, unit: p.unit, qty })),
      subtotal: totals.subtotal, delivery: totals.delivery, discount: totals.discount, total: totals.total,
      customer: { name: form.name.trim(), phone: form.phone, address: form.address.trim(), apt: form.apt.trim(), comment: form.comment.trim() },
      slot: day === 'asap' ? 'Как можно скорее, ~60 минут' : `${day === 'today' ? 'Сегодня' : 'Завтра'}, ${slot}`,
      payment: pay, status: 'new', mine: true,
    }
    try {
      await submitOrder(order)
      addOrder(order)
      if (!profile) signIn({ name: order.customer.name, phone: order.customer.phone, address: order.customer.address, apt: form.apt })
      clear()
      toast({ text: `Заказ №${order.id} оформлен` })
      go('order-' + order.id)
    } catch (err) {
      setNetErr((err as Error).message)
    } finally { setBusy(false) }
  }

  const daySlots = day === 'today' ? slots.today : slots.tomorrow

  return (
    <div className="mx-auto max-w-[1180px] px-4 pt-6 sm:px-6 sm:pt-10">
      <h1 className="font-display text-[28px] font-semibold sm:text-[36px]">Оформление заказа</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div className="space-y-4">
          <section className="rounded-[28px] bg-white p-5 shadow-card sm:p-7">
            <h2 className="mb-4 text-lg font-semibold">Получатель</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Имя" error={errors.name}><input id="f-name" autoComplete="name" value={form.name} onChange={set('name')} placeholder="Жавохир" className={inputCls(errors.name)} /></Field>
              <Field label="Телефон" error={errors.phone} hint="Позвоним, когда курьер будет рядом"><input id="f-phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} onFocus={() => !form.phone && setForm({ ...form, phone: '+7 ' })} placeholder="+7 701 234 56 78" className={inputCls(errors.phone)} /></Field>
            </div>
          </section>

          <section className="rounded-[28px] bg-white p-5 shadow-card sm:p-7">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><MapPin size={19} className="text-basil" /> Адрес доставки</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[2fr_1fr]">
              <Field label="Улица и дом" error={errors.address}><input id="f-address" autoComplete="street-address" value={form.address} onChange={set('address')} placeholder="пр. Абая, 150" className={inputCls(errors.address)} /></Field>
              <Field label="Квартира, подъезд, этаж"><input value={form.apt} onChange={set('apt')} placeholder="кв. 24, под. 2, эт. 5" className={inputCls()} /></Field>
            </div>
            <div className="mt-4"><Field label="Комментарий курьеру"><textarea value={form.comment} onChange={set('comment')} rows={2} placeholder="Например: домофон не работает, позвоните" className={cx(inputCls(), 'h-auto py-3')} /></Field></div>
          </section>

          <section className="rounded-[28px] bg-white p-5 shadow-card sm:p-7">
            <h2 className="mb-4 text-lg font-semibold">Когда привезти</h2>
            <div className="grid grid-cols-3 gap-2">
              {([['asap', 'Как можно скорее'], ['today', 'Сегодня'], ['tomorrow', 'Завтра']] as const).map(([k, l]) => (
                <button key={k} disabled={k === 'today' && !slots.today.length} onClick={() => setDay(k)} aria-pressed={day === k}
                  className={cx('flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl px-2 text-center text-[14px] font-semibold ring-1 ring-inset transition sm:text-[15px] disabled:opacity-40', day === k ? 'bg-basil text-white ring-basil' : 'ring-line hover:ring-ink/30')}>
                  {k === 'asap' && <Zap size={16} className={day === k ? 'text-lime' : 'text-basil'} />}{l}
                </button>
              ))}
            </div>
            {day === 'asap' ? (
              <p className="mt-4 rounded-2xl bg-basil-soft p-4 text-[15px] text-basil-deep">Соберём сразу после оформления и привезём примерно за 60 минут.</p>
            ) : (
              <div className="no-bar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
                {daySlots.map((s) => (
                  <button key={s} onClick={() => { setSlot(s); setErrors({ ...errors, slot: '' }) }} aria-pressed={slot === s} className={cx('shrink-0 rounded-full px-4 py-2.5 text-[15px] font-medium tabular-nums ring-1 ring-inset transition', slot === s ? 'bg-lime text-basil-deep ring-lime' : 'ring-line hover:ring-ink/30')}>{s}</button>
                ))}
              </div>
            )}
            {errors.slot && <p className="mt-2 text-[13px] text-tomato">{errors.slot}</p>}
          </section>

          <section className="rounded-[28px] bg-white p-5 shadow-card sm:p-7">
            <h2 className="mb-4 text-lg font-semibold">Оплата</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {PAY.map(({ k, label, sub, icon: Icon }) => (
                <label key={k} className={cx('flex cursor-pointer gap-3 rounded-2xl p-4 ring-1 ring-inset transition', pay === k ? 'bg-basil-soft ring-2 ring-basil' : 'ring-line hover:ring-ink/30')}>
                  <input type="radio" name="pay" className="sr-only" checked={pay === k} onChange={() => setPay(k)} />
                  <Icon size={22} className={pay === k ? 'text-basil' : 'text-muted'} />
                  <span><b className="block text-[15px] font-semibold">{label}</b><span className="text-[13px] text-muted">{sub}</span></span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-[96px]">
          <div className="rounded-[28px] bg-white p-5 shadow-card sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Ваш заказ</h2>
              <button onClick={() => useUI.getState().setCart(true)} className="text-sm font-semibold text-basil hover:underline">Изменить</button>
            </div>
            <ul className="no-bar mt-3 max-h-[240px] space-y-3 overflow-y-auto">
              {totals.lines.map(({ p, qty }) => (
                <li key={p.id} className="flex items-center gap-3">
                  <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#F4F3EC]"><Photo p={p} className={p.photo ? 'h-full w-full rounded-xl' : 'h-8 w-8'} /><span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-bold text-white">{qty}</span></span>
                  <span className="min-w-0 flex-1 truncate text-[14px]">{p.name}</span>
                  <span className="text-[14px] font-semibold tabular-nums">{tenge(p.price * qty)}</span>
                </li>
              ))}
            </ul>
            <div className="my-4"><FreeDeliveryBar subtotal={totals.subtotal} compact /></div>
            <dl className="space-y-1.5 border-t border-line pt-4 text-[15px]">
              <div className="flex justify-between"><dt className="text-muted">Товары</dt><dd className="tabular-nums">{tenge(totals.subtotal)}</dd></div>
              {totals.saved > 0 && <div className="flex justify-between text-tomato"><dt>Выгода по акциям</dt><dd className="tabular-nums">−{tenge(totals.saved)}</dd></div>}
              {totals.discount > 0 && <div className="flex justify-between text-basil"><dt>Промокод {totals.promo}</dt><dd className="tabular-nums">−{tenge(totals.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">Доставка</dt><dd className="tabular-nums">{totals.delivery ? tenge(totals.delivery) : <span className="font-semibold text-basil">Бесплатно</span>}</dd></div>
              <div className="flex justify-between pt-2 text-xl font-bold"><dt>Итого</dt><dd className="tabular-nums">{tenge(totals.total)}</dd></div>
            </dl>
            {netErr && <p role="alert" className="mt-4 rounded-2xl bg-[#FDECE6] p-3 text-[14px] text-tomato">{netErr}</p>}
            <Button size="lg" className="mt-5 hidden w-full lg:flex" disabled={busy} onClick={place}>
              {busy ? <><Loader2 size={19} className="animate-spin" /> Оформляем…</> : <>Оформить заказ на {tenge(totals.total)}</>}
            </Button>
            <p className="mt-3 hidden items-center justify-center gap-1.5 text-[13px] text-muted lg:flex"><Lock size={13} /> Оплата после сборки, деньги не списываются заранее</p>
          </div>
        </aside>
      </div>

      {/* Липкая кнопка на телефоне */}
      <div className="fixed inset-x-0 bottom-[68px] z-40 border-t border-line bg-white/95 p-3 backdrop-blur lg:hidden">
        <Button size="lg" className="w-full justify-between" disabled={busy} onClick={place}>
          {busy ? <span className="flex items-center gap-2"><Loader2 size={19} className="animate-spin" /> Оформляем…</span> : <><span>Оформить заказ</span><span className="tabular-nums">{tenge(totals.total)}</span></>}
        </Button>
      </div>
      <div className="h-24 lg:hidden" />
    </div>
  )
}
