import { useRef, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Eye, Heart, Plus } from 'lucide-react'
import type { Product } from '../data/catalog'
import { useCart, useFav, useShop, useUI } from '../store'
import { flyToCart } from '../lib/fly'
import { cx, pct } from '../lib/util'
import { Photo, Price, ProductImg, Stars, Stepper } from './ui'

/** Общая логика добавления в корзину: анимация, счётчик, уведомление. */
export function useAddToCart() {
  const add = useCart((s) => s.add)
  const { toast, pulse, setCart } = useUI()
  return (p: Product, from?: HTMLElement | null, n = 1) => {
    if (p.stock <= 0) { toast({ text: 'Этот товар закончился', tone: 'err' }); return }
    add(p.id, n)
    flyToCart(from ?? null)
    setTimeout(pulse, 600)
    toast({ text: `${p.name} в корзине`, img: p.photo ?? p.img, action: { label: 'Открыть', run: () => setCart(true) } })
  }
}

export function useFavToggle() {
  const toggle = useFav((s) => s.toggle)
  const toast = useUI((s) => s.toast)
  return (p: Product) => {
    const on = toggle(p.id)
    toast({ text: on ? 'Добавлено в избранное' : 'Убрано из избранного', img: p.photo ?? p.img })
  }
}

export function ProductCard({ p, className }: { p: Product; className?: string }) {
  const qty = useCart((s) => s.items[p.id] ?? 0)
  const setQty = useCart((s) => s.set)
  const fav = useFav((s) => s.ids.includes(p.id))
  const tint = useShop((s) => s.categories.find((c) => c.id === p.cat)?.tint ?? '#F1F0EA')
  const quick = useUI((s) => s.quick)
  const addToCart = useAddToCart()
  const toggleFav = useFavToggle()
  const imgRef = useRef<HTMLDivElement>(null)
  const off = pct(p.price, p.oldPrice)
  const out = p.stock <= 0

  return (
    <article className={cx('group relative flex flex-col rounded-[24px] bg-white p-2 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift', className)}>
      <div className="relative aspect-square overflow-hidden rounded-[18px]" style={{ background: tint }}>
        <button onClick={() => quick(p.id)} className="absolute inset-0 grid place-items-center" aria-label={`Подробнее: ${p.name}`}>
          {p.photo ? (
            <div ref={imgRef} className="h-full w-full transition duration-500 ease-out group-hover:scale-105">
              <Photo p={p} alt={p.name} className={cx('h-full w-full', out && 'grayscale opacity-60')} />
            </div>
          ) : (
            <div ref={imgRef} className="h-[62%] w-[62%] transition duration-500 ease-out group-hover:scale-110 group-hover:-rotate-3">
              <ProductImg img={p.img} alt={p.name} className={cx('h-full w-full', out && 'grayscale opacity-60')} />
            </div>
          )}
        </button>
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
          {off > 0 && <span className="rounded-full bg-tomato px-2.5 py-1 text-[13px] font-bold leading-none text-white">−{off}%</span>}
          {p.tags.includes('new') && <span className="rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold leading-none text-ink">Новинка</span>}
          {p.sold > 1000 && !off && <span className="rounded-full bg-ink px-2.5 py-1 text-[12px] font-semibold leading-none text-white">Хит</span>}
        </div>
        <button
          onClick={() => toggleFav(p)}
          aria-label={fav ? 'Убрать из избранного' : 'В избранное'}
          aria-pressed={fav}
          className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-white/80 backdrop-blur transition hover:bg-white active:scale-90"
        >
          <Heart key={String(fav)} size={18} className={cx('transition', fav ? 'fill-tomato text-tomato animate-pop' : 'text-ink')} />
        </button>
        <button
          onClick={() => quick(p.id)}
          className="absolute bottom-2.5 left-1/2 hidden -translate-x-1/2 translate-y-3 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/95 px-3.5 py-2 text-[13px] font-semibold text-ink opacity-0 shadow-card transition group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 md:flex"
        >
          <Eye size={15} /> Быстрый просмотр
        </button>
        {out && <span className="absolute inset-x-2 bottom-2 rounded-full bg-ink/80 py-1.5 text-center text-[13px] font-semibold text-white">Нет в наличии</span>}
      </div>

      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
        <Price price={p.price} old={p.oldPrice} />
        <h3 className="mt-1 line-clamp-2 min-h-[2.6em] text-[15px] leading-[1.3] text-ink">
          <button onClick={() => quick(p.id)} className="text-left hover:text-basil">{p.name}</button>
        </h3>
        <div className="mt-1.5 mb-3 flex items-center justify-between text-[13px] text-muted">
          <span>{p.unit}</span>
          <Stars value={p.rating} />
        </div>
        <div className="mt-auto">
          {qty > 0 ? (
            <Stepper qty={qty} onChange={(n) => setQty(p.id, n)} />
          ) : (
            <button
              onClick={() => addToCart(p, imgRef.current)}
              disabled={out}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-basil-soft font-semibold text-basil-deep transition hover:bg-basil hover:text-white active:scale-[.97] disabled:opacity-40"
            >
              <Plus size={17} strokeWidth={2.5} /> В корзину
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

/** Горизонтальная полка с прокруткой и стрелками. */
export function Shelf({ items, title, sub, href, extra }: { items: Product[]; title: string; sub?: ReactNode; href?: string; extra?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const by = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <section>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-[22px] font-semibold leading-tight tracking-tight text-ink sm:text-[28px]">{title}</h2>
          {sub && <div className="mt-1 text-[15px] text-muted">{sub}</div>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {extra}
          {href && <a href={href} className="rounded-full px-3 py-2 text-[15px] font-semibold text-basil hover:bg-basil-soft">Все</a>}
          <button aria-label="Прокрутить назад" onClick={() => by(-1)} className="hidden h-10 w-10 place-items-center rounded-full bg-white text-ink shadow-card transition hover:bg-ink hover:text-white md:grid"><ChevronLeft size={18} /></button>
          <button aria-label="Прокрутить вперёд" onClick={() => by(1)} className="hidden h-10 w-10 place-items-center rounded-full bg-white text-ink shadow-card transition hover:bg-ink hover:text-white md:grid"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div
        ref={ref}
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') by(1); if (e.key === 'ArrowLeft') by(-1) }}
        className="no-bar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-4 pt-1 outline-none sm:-mx-6 sm:gap-4 sm:scroll-px-6 sm:px-6"
      >
        {items.map((p) => (
          <div key={p.id} className="w-[46%] min-w-0 shrink-0 snap-start sm:w-[31%] md:w-[23%] lg:w-[18.6%]">
            <ProductCard p={p} className="h-full" />
          </div>
        ))}
      </div>
    </section>
  )
}

export function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">{children}</div>
}
