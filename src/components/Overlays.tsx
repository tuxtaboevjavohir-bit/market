import { useEffect, useRef, useState } from 'react'
import { Check, Heart, Leaf, Plus, ShieldCheck, Tag, Trash2, Truck, X } from 'lucide-react'
import { FREE_DELIVERY_FROM, useCart, useCartTotals, useFav, useShop, useUI } from '../store'
import { go } from '../lib/router'
import { cx, imgSrc, pct, plural, tenge } from '../lib/util'
import { Button, Empty, Modal, Photo, Price, ProductImg, Stars, Stepper } from './ui'
import { useAddToCart, useFavToggle } from './ProductCard'

/* ─────────── Прогресс до бесплатной доставки ─────────── */
export function FreeDeliveryBar({ subtotal, compact }: { subtotal: number; compact?: boolean }) {
  const left = FREE_DELIVERY_FROM - subtotal
  const done = left <= 0
  const w = Math.min(100, (subtotal / FREE_DELIVERY_FROM) * 100)
  return (
    <div className={cx('rounded-2xl', compact ? '' : 'bg-white p-4 shadow-card')}>
      <div className="mb-2 flex items-center gap-2 text-[14px]">
        <Truck size={17} className={done ? 'text-basil' : 'text-muted'} />
        {done ? <b className="text-basil">Доставка бесплатная</b> : <span>Добавьте ещё <b>{tenge(left)}</b> до бесплатной доставки</span>}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[#EDECE4]">
        <div className="h-full rounded-full bg-gradient-to-r from-basil to-[#7CC46A] transition-[width] duration-700" style={{ width: `${w}%` }} />
      </div>
    </div>
  )
}

/* ─────────── Корзина ─────────── */
export function CartDrawer() {
  const open = useUI((s) => s.cartOpen)
  const setCart = useUI((s) => s.setCart)
  const toast = useUI((s) => s.toast)
  const { lines, count, subtotal, saved, discount, delivery, total, promo } = useCartTotals()
  const { set, remove, add, clear, applyPromo } = useCart()
  const products = useShop((s) => s.products)
  const addToCart = useAddToCart()
  const [code, setCode] = useState('')
  const [codeErr, setCodeErr] = useState('')
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setCart(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    panel.current?.focus()
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open, setCart])

  if (!open) return null

  const inCartIds = new Set(lines.map((l) => l.p.id))
  const cats = new Set(lines.map((l) => l.p.cat))
  const upsell = products
    .filter((p) => !inCartIds.has(p.id) && p.stock > 0 && (cats.size ? !cats.has(p.cat) : true) && p.price < 1500)
    .sort((a, b) => b.sold - a.sold)
    .slice(0, 6)

  const removeLine = (id: string, qty: number, name: string) => {
    remove(id)
    toast({ text: `${name} удалён`, action: { label: 'Вернуть', run: () => add(id, qty) } })
  }

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal aria-label="Корзина">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] animate-fade" onClick={() => setCart(false)} />
      <div ref={panel} tabIndex={-1} className="absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col bg-paper shadow-lift outline-none animate-slidein">
        <div className="flex items-center justify-between px-5 pb-3 pt-5">
          <div>
            <h2 className="font-display text-2xl font-semibold">Корзина</h2>
            {count > 0 && <p className="text-sm text-muted">{count} {plural(count, 'товар', 'товара', 'товаров')}</p>}
          </div>
          <div className="flex items-center gap-1">
            {count > 0 && <button onClick={() => { const snap = { ...useCart.getState().items }; clear(); toast({ text: 'Корзина очищена', action: { label: 'Вернуть', run: () => Object.entries(snap).forEach(([id, q]) => add(id, q)) } }) }} className="rounded-full px-3 py-2 text-sm text-muted hover:bg-black/5">Очистить</button>}
            <button onClick={() => setCart(false)} aria-label="Закрыть корзину" className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-card hover:bg-[#F1F0E9]"><X size={19} /></button>
          </div>
        </div>

        {count === 0 ? (
          <div className="flex-1 overflow-y-auto">
            <Empty img="1f9fa" title="Корзина пока пуста" text="Положите что-нибудь вкусное — привезём за час." action={<Button onClick={() => { setCart(false); go('catalog') }}>Перейти в каталог</Button>} />
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-6">
              <FreeDeliveryBar subtotal={subtotal} />
              <ul className="divide-y divide-line rounded-3xl bg-white px-4 shadow-card">
                {lines.map(({ p, qty }) => (
                  <li key={p.id} className="flex gap-3 py-4 animate-rise">
                    <button onClick={() => useUI.getState().quick(p.id)} className="grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-2xl bg-[#F4F3EC]">
                      <Photo p={p} className={p.photo ? 'h-full w-full' : 'h-12 w-12'} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-2 text-[15px] leading-snug">{p.name}</p>
                        <button aria-label={`Удалить ${p.name}`} onClick={() => removeLine(p.id, qty, p.name)} className="-mr-2 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted hover:bg-black/5 hover:text-tomato"><Trash2 size={16} /></button>
                      </div>
                      <p className="text-[13px] text-muted">{p.unit}</p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="w-[116px]"><Stepper size="sm" tone="soft" qty={qty} onChange={(n) => (n <= 0 ? removeLine(p.id, qty, p.name) : set(p.id, n))} /></div>
                        <div className="text-right">
                          <p className={cx('font-bold tabular-nums', p.oldPrice && 'text-tomato')}>{tenge(p.price * qty)}</p>
                          {p.oldPrice && <p className="text-[12px] text-muted line-through tabular-nums">{tenge(p.oldPrice * qty)}</p>}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {upsell.length > 0 && (
                <div>
                  <h3 className="mb-3 font-semibold">Не забудьте</h3>
                  <div className="no-bar -mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
                    {upsell.map((p) => (
                      <div key={p.id} className="w-[132px] shrink-0 rounded-2xl bg-white p-2 shadow-card">
                        <div className="grid h-20 place-items-center overflow-hidden rounded-xl bg-[#F4F3EC]"><Photo p={p} className={p.photo ? 'h-full w-full' : 'h-12 w-12'} /></div>
                        <p className="mt-2 line-clamp-1 text-[13px]">{p.name}</p>
                        <div className="mt-1 flex items-center justify-between">
                          <span className="text-[14px] font-bold tabular-nums">{tenge(p.price)}</span>
                          <button aria-label={`Добавить ${p.name}`} onClick={(e) => addToCart(p, e.currentTarget.closest('div')?.parentElement?.querySelector('img') ?? null)} className="grid h-8 w-8 place-items-center rounded-full bg-basil text-white active:scale-90"><Plus size={16} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-3xl bg-white p-4 shadow-card">
                {promo ? (
                  <div className="flex items-center gap-2 text-[15px] text-basil"><Tag size={17} /> Промокод <b>{promo}</b> применён: −10%</div>
                ) : (
                  <form onSubmit={(e) => { e.preventDefault(); if (applyPromo(code)) { setCodeErr(''); toast({ text: 'Промокод применён' }) } else setCodeErr('Такого промокода нет. Попробуйте СОЧНО10') }} className="flex gap-2">
                    <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Промокод" aria-label="Промокод" className="h-11 min-w-0 flex-1 rounded-full bg-[#F1F0E9] px-4 text-base outline-none focus:ring-2 focus:ring-basil" />
                    <Button variant="ghost" type="submit">Применить</Button>
                  </form>
                )}
                {codeErr && <p className="mt-2 text-[13px] text-tomato">{codeErr}</p>}
              </div>
            </div>

            <div className="border-t border-line bg-white px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-4">
              <dl className="space-y-1.5 text-[15px]">
                <div className="flex justify-between"><dt className="text-muted">Товары</dt><dd className="tabular-nums">{tenge(subtotal)}</dd></div>
                {saved > 0 && <div className="flex justify-between text-tomato"><dt>Ваша выгода</dt><dd className="tabular-nums">−{tenge(saved)}</dd></div>}
                {discount > 0 && <div className="flex justify-between text-basil"><dt>Промокод</dt><dd className="tabular-nums">−{tenge(discount)}</dd></div>}
                <div className="flex justify-between"><dt className="text-muted">Доставка</dt><dd className="tabular-nums">{delivery ? tenge(delivery) : <span className="font-semibold text-basil">Бесплатно</span>}</dd></div>
              </dl>
              <Button size="lg" className="mt-4 w-full justify-between" onClick={() => { setCart(false); go('checkout') }}>
                <span>Оформить заказ</span><span className="tabular-nums">{tenge(total)}</span>
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ─────────── Быстрый просмотр ─────────── */
export function QuickView() {
  const id = useUI((s) => s.quickId)
  const quick = useUI((s) => s.quick)
  const products = useShop((s) => s.products)
  const cat = useShop((s) => s.categories)
  const qtyInCart = useCart((s) => (id ? s.items[id] ?? 0 : 0))
  const setQty = useCart((s) => s.set)
  const fav = useFav((s) => (id ? s.ids.includes(id) : false))
  const toggleFav = useFavToggle()
  const addToCart = useAddToCart()
  const imgRef = useRef<HTMLDivElement>(null)
  const p = products.find((x) => x.id === id)
  const close = () => quick(null)
  if (!p) return <Modal open={false} onClose={close} label="">{null}</Modal>
  const c = cat.find((x) => x.id === p.cat)
  const off = pct(p.price, p.oldPrice)
  const related = products.filter((x) => x.cat === p.cat && x.id !== p.id).sort((a, b) => b.sold - a.sold).slice(0, 4)

  return (
    <Modal open={!!p} onClose={close} wide label={p.name}>
      <div className="grid md:grid-cols-2">
        <div className="relative grid aspect-[4/3] place-items-center md:aspect-auto md:min-h-[460px] md:rounded-l-[28px]" style={{ background: c?.tint }}>
          {p.photo
            ? <div ref={imgRef} className="absolute inset-0 overflow-hidden md:rounded-l-[28px]"><Photo p={p} alt={p.name} className="h-full w-full" /></div>
            : <div ref={imgRef} className="h-[58%] w-[58%] animate-rise"><ProductImg img={p.img} alt={p.name} className="h-full w-full" /></div>}
          {off > 0 && <span className="absolute left-4 top-4 rounded-full bg-tomato px-3 py-1.5 text-sm font-bold text-white">−{off}%</span>}
        </div>
        <div className="flex flex-col p-6 md:p-8">
          <a href={`#catalog-${p.cat}`} onClick={close} className="text-sm font-medium text-basil hover:underline">{c?.name}</a>
          <h2 className="mt-1 font-display text-[26px] font-semibold leading-tight">{p.name}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
            <Stars value={p.rating} count={p.reviews} />
            <span>{p.unit}</span>
            <span>{p.brand}</span>
          </div>
          <div className="mt-5"><Price price={p.price} old={p.oldPrice} size="lg" /></div>
          <p className="mt-4 text-[15px] leading-relaxed text-ink/80">{p.desc}</p>
          <ul className="mt-5 space-y-2 text-[14px]">
            {p.tags.includes('local') && <li className="flex items-center gap-2"><Leaf size={16} className="text-basil" /> От местного производителя</li>}
            <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-basil" /> Вернём деньги, если продукт не понравится</li>
            <li className={cx('flex items-center gap-2', p.stock < 30 && 'text-tomato')}><Check size={16} className={p.stock < 30 ? '' : 'text-basil'} /> {p.stock > 0 ? (p.stock < 30 ? `Осталось ${p.stock} шт.` : 'В наличии') : 'Нет в наличии'}</li>
          </ul>
          <div className="mt-6 flex gap-2">
            <div className="flex-1">
              {qtyInCart > 0
                ? <Stepper size="lg" qty={qtyInCart} onChange={(n) => setQty(p.id, n)} />
                : <Button size="lg" className="w-full" disabled={p.stock <= 0} onClick={() => addToCart(p, imgRef.current)}><Plus size={19} /> В корзину</Button>}
            </div>
            <button onClick={() => toggleFav(p)} aria-pressed={fav} aria-label="В избранное" className="grid h-14 w-14 place-items-center rounded-full bg-white ring-1 ring-line transition hover:ring-ink/20 active:scale-90">
              <Heart size={21} className={fav ? 'fill-tomato text-tomato' : ''} />
            </button>
          </div>
          {related.length > 0 && (
            <div className="mt-7">
              <h3 className="mb-3 text-sm font-semibold text-muted">Похожие товары</h3>
              <div className="grid grid-cols-4 gap-2">
                {related.map((r) => (
                  <button key={r.id} onClick={() => quick(r.id)} className="rounded-2xl bg-white p-2 text-left shadow-card transition hover:-translate-y-0.5">
                    <div className="grid aspect-square place-items-center overflow-hidden rounded-xl" style={{ background: c?.tint }}><Photo p={r} className={r.photo ? 'h-full w-full' : 'h-3/5 w-3/5'} /></div>
                    <p className="mt-1.5 line-clamp-1 text-[12px]">{r.name}</p>
                    <p className="text-[13px] font-bold tabular-nums">{tenge(r.price)}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

/* ─────────── Уведомления ─────────── */
export function Toasts() {
  const toasts = useUI((s) => s.toasts)
  const dismiss = useUI((s) => s.dismiss)
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[92px] z-[80] flex flex-col items-center gap-2 px-4 md:bottom-6 md:left-auto md:right-6 md:items-end" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={cx('pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl py-2.5 pl-3 pr-2 text-[15px] shadow-lift animate-rise', t.tone === 'err' ? 'bg-tomato text-white' : 'bg-ink text-white')}>
          {t.img ? <img src={imgSrc(t.img)} alt="" className="h-8 w-8 rounded-lg object-cover" /> : <Check size={18} className="ml-1 text-lime" />}
          <span className="min-w-0 flex-1 truncate">{t.text}</span>
          {t.action && <button onClick={() => { t.action!.run(); dismiss(t.id) }} className="rounded-full px-3 py-1.5 font-semibold text-lime hover:bg-white/10">{t.action.label}</button>}
        </div>
      ))}
    </div>
  )
}
