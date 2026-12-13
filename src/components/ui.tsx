import { useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes } from 'react'
import { Minus, Plus, Star, X } from 'lucide-react'
import { cx, imgSrc, tenge } from '../lib/util'

/* ─── Логотип: капля-лист и словесный знак ─── */
export function Logo({ light = false, className = '' }: { light?: boolean; className?: string }) {
  return (
    <a href="#home" className={cx('flex items-center gap-2 select-none', className)} aria-label="Сочно — на главную">
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden>
        <circle cx="20" cy="22" r="15" fill={light ? '#CFF26B' : '#1D6B45'} />
        <path d="M20 7c6 1 10 5 10 11-6 0-10-4-10-11Z" fill={light ? '#fff' : '#CFF26B'} />
        <circle cx="15" cy="24" r="3.2" fill={light ? '#0F3D27' : '#fff'} opacity=".9" />
      </svg>
      <span className={cx('font-display text-[22px] font-semibold tracking-tight', light ? 'text-white' : 'text-ink')}>сочно</span>
    </a>
  )
}

/* ─── Кнопки ─── */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'lime' | 'ghost' | 'light' | 'danger'; size?: 'sm' | 'md' | 'lg' }
export function Button({ variant = 'primary', size = 'md', className, children, ...rest }: BtnProps) {
  const v = {
    primary: 'bg-basil text-white hover:bg-basil-deep',
    lime: 'bg-lime text-basil-deep hover:brightness-95',
    ghost: 'bg-transparent text-ink ring-1 ring-inset ring-line hover:bg-white hover:ring-ink/20',
    light: 'bg-white text-ink hover:bg-white/90',
    danger: 'bg-tomato text-white hover:brightness-95',
  }[variant]
  const s = { sm: 'h-9 px-3.5 text-sm', md: 'h-11 px-5 text-[15px]', lg: 'h-14 px-7 text-base' }[size]
  return (
    <button
      className={cx('inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[.97] disabled:opacity-50 disabled:pointer-events-none', v, s, className)}
      {...rest}
    >
      {children}
    </button>
  )
}

/* ─── Счётчик количества ─── */
export function Stepper({ qty, onChange, size = 'md', tone = 'lime' }: { qty: number; onChange: (n: number) => void; size?: 'sm' | 'md' | 'lg'; tone?: 'lime' | 'soft' }) {
  const h = { sm: 'h-8', md: 'h-10', lg: 'h-12' }[size]
  const w = { sm: 'w-8', md: 'w-10', lg: 'w-12' }[size]
  return (
    <div className={cx('flex items-center justify-between rounded-full font-semibold', h, tone === 'lime' ? 'bg-lime text-basil-deep' : 'bg-basil-soft text-basil-deep')}>
      <button aria-label="Меньше" onClick={() => onChange(qty - 1)} className={cx('grid place-items-center rounded-full transition hover:bg-black/5 active:scale-90', h, w)}>
        <Minus size={16} strokeWidth={2.5} />
      </button>
      <span key={qty} className="min-w-6 text-center tabular-nums animate-pop">{qty}</span>
      <button aria-label="Больше" onClick={() => onChange(qty + 1)} className={cx('grid place-items-center rounded-full transition hover:bg-black/5 active:scale-90', h, w)}>
        <Plus size={16} strokeWidth={2.5} />
      </button>
    </div>
  )
}

/* ─── Цена ─── */
export function Price({ price, old, size = 'md' }: { price: number; old?: number; size?: 'sm' | 'md' | 'lg' }) {
  const big = { sm: 'text-base', md: 'text-lg', lg: 'text-3xl' }[size]
  return (
    <div className="flex items-baseline gap-2 flex-wrap">
      <span className={cx('font-bold tabular-nums tracking-tight', big, old ? 'text-tomato' : 'text-ink')}>{tenge(price)}</span>
      {old ? <span className="text-sm text-muted line-through tabular-nums">{tenge(old)}</span> : null}
    </div>
  )
}

export function Stars({ value, count }: { value: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[13px] text-muted">
      <Star size={13} className="fill-amber-400 text-amber-400" />
      <span className="font-semibold text-ink">{value.toFixed(1)}</span>
      {count != null && <span>({count})</span>}
    </span>
  )
}

/* ─── Картинка продукта ─── */
export function ProductImg({ img, alt, className }: { img: string; alt: string; className?: string }) {
  return <img src={imgSrc(img)} alt={alt} draggable={false} className={cx('object-contain drop-shadow-[0_14px_16px_rgba(19,38,28,.18)]', className)} />
}

/* ─── Фото товара: настоящее, если есть, иначе иллюстрация ─── */
export function Photo({ p, alt = '', className }: { p: { img: string; photo?: string }; alt?: string; className?: string }) {
  const [bad, setBad] = useState(false)
  if (p.photo && !bad) return <img src={p.photo} alt={alt} loading="lazy" draggable={false} onError={() => setBad(true)} className={cx('object-cover', className)} />
  return <img src={imgSrc(p.img)} alt={alt} draggable={false} className={cx('object-contain', className)} />
}

/* ─── Модальное окно (по центру на десктопе, шторка снизу на телефоне) ─── */
export function Modal({ open, onClose, children, wide = false, label }: { open: boolean; onClose: () => void; children: ReactNode; wide?: boolean; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.() }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-6" role="dialog" aria-modal aria-label={label}>
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] animate-fade" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        className={cx(
          'relative w-full bg-paper outline-none shadow-lift max-h-[92dvh] overflow-y-auto overscroll-contain',
          'rounded-t-[28px] sm:rounded-[28px] animate-sheet sm:animate-rise',
          wide ? 'sm:max-w-4xl' : 'sm:max-w-lg',
        )}
      >
        <button onClick={onClose} aria-label="Закрыть" className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-ink shadow-card hover:bg-white">
          <X size={18} />
        </button>
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-line sm:hidden" />
        {children}
      </div>
    </div>
  )
}

/* ─── Скелетон ─── */
export function Skel({ className }: { className?: string }) {
  return (
    <div className={cx('relative overflow-hidden rounded-2xl bg-[#EFEEE7]', className)}>
      <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/70 to-transparent animate-[shimmer_1.3s_infinite]" />
    </div>
  )
}

export function CardSkeleton() {
  return (
    <div className="rounded-[24px] bg-white p-2.5 shadow-card">
      <Skel className="aspect-square rounded-[18px]" />
      <div className="space-y-2 p-2 pt-3">
        <Skel className="h-5 w-1/2" />
        <Skel className="h-4 w-4/5" />
        <Skel className="h-10 w-full rounded-full" />
      </div>
    </div>
  )
}

/* ─── Пустое состояние ─── */
export function Empty({ img, title, text, action }: { img: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-6 py-16 text-center">
      <div className="relative mb-6 grid h-40 w-40 place-items-center rounded-full bg-basil-soft">
        <ProductImg img={img} alt="" className="h-24 w-24 animate-float" />
      </div>
      <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
      <p className="mt-2 text-muted">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function SectionHead({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-[22px] sm:text-[28px] font-semibold leading-tight tracking-tight text-ink">{title}</h2>
        {sub && <p className="mt-1 text-[15px] text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-[13px] text-tomato">{error}</span> : hint ? <span className="mt-1 block text-[13px] text-muted">{hint}</span> : null}
    </label>
  )
}

export const inputCls = (err?: string) =>
  cx('h-12 w-full rounded-2xl bg-white px-4 text-base text-ink ring-1 ring-inset outline-none transition placeholder:text-muted/70 focus:ring-2 focus:ring-basil',
    err ? 'ring-tomato' : 'ring-line')
