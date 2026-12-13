import { useEffect, useMemo, useRef, useState } from 'react'
import { Clock, Plus, Search as SearchIcon, X } from 'lucide-react'
import { useCart, useShop, useUI } from '../store'
import { go, useFilters } from '../lib/router'
import { cx, imgSrc, norm, safeStorage, tenge } from '../lib/util'
import { useAddToCart } from './ProductCard'
import { Photo } from './ui'

const POPULAR = ['клубника', 'молоко', 'авокадо', 'круассан', 'пельмени', 'мёд']

function readRecent(): string[] {
  try { return JSON.parse(safeStorage.getItem('sochno-recent') ?? '[]') } catch { return [] }
}

/** Поиск с мгновенными подсказками и навигацией с клавиатуры. */
export function Search({ className, autoFocus }: { className?: string; autoFocus?: boolean }) {
  const products = useShop((s) => s.products)
  const categories = useShop((s) => s.categories)
  const patch = useFilters((s) => s.patch)
  const inCart = useCart((s) => s.items)
  const addToCart = useAddToCart()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(-1)
  const [recent, setRecent] = useState<string[]>(readRecent)
  const box = useRef<HTMLDivElement>(null)

  const n = norm(q)
  const hits = useMemo(() => {
    if (!n) return []
    return products
      .map((p) => {
        const name = norm(p.name)
        const score = name.startsWith(n) ? 3 : name.split(' ').some((w) => w.startsWith(n)) ? 2 : name.includes(n) || norm(p.brand).includes(n) ? 1 : 0
        return { p, score }
      })
      .filter((x) => x.score)
      .sort((a, b) => b.score - a.score || b.p.sold - a.p.sold)
      .slice(0, 6)
      .map((x) => x.p)
  }, [n, products])
  const cats = n ? categories.filter((c) => norm(c.name).includes(n)).slice(0, 2) : []

  useEffect(() => {
    const on = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', on)
    return () => document.removeEventListener('mousedown', on)
  }, [])

  const submit = (term = q) => {
    const t = term.trim()
    if (t) {
      const next = [t, ...recent.filter((x) => x !== t)].slice(0, 5)
      setRecent(next); safeStorage.setItem('sochno-recent', JSON.stringify(next))
    }
    patch({ q: t }); setOpen(false); setQ(t); go('catalog')
    ;(document.activeElement as HTMLElement)?.blur()
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, hits.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, -1)) }
    else if (e.key === 'Escape') setOpen(false)
    else if (e.key === 'Enter') {
      e.preventDefault()
      if (hi >= 0 && hits[hi]) { openQuick(hits[hi].id); setOpen(false) } else submit()
    }
  }

  return (
    <div ref={box} className={cx('relative', className)}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); submit() }} className="relative">
        <SearchIcon size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(-1) }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder="Найти продукты, например «клубника»"
          aria-label="Поиск товаров"
          aria-autocomplete="list"
          aria-expanded={open}
          className="h-12 w-full rounded-full bg-[#F1F0E9] pl-11 pr-11 text-base text-ink outline-none ring-basil transition placeholder:text-muted/80 focus:bg-white focus:ring-2"
        />
        {q && (
          <button type="button" aria-label="Очистить поиск" onClick={() => { setQ(''); patch({ q: '' }) }} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-black/5">
            <X size={16} />
          </button>
        )}
      </form>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-3xl bg-white p-2 shadow-lift ring-1 ring-line animate-rise" role="listbox">
          {!n && (
            <div className="p-3">
              {recent.length > 0 && (
                <>
                  <p className="mb-2 text-[13px] font-medium text-muted">Вы искали</p>
                  <div className="mb-4 flex flex-wrap gap-2">
                    {recent.map((r) => (
                      <button key={r} onClick={() => submit(r)} className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F0E9] px-3 py-1.5 text-sm hover:bg-basil-soft"><Clock size={13} />{r}</button>
                    ))}
                  </div>
                </>
              )}
              <p className="mb-2 text-[13px] font-medium text-muted">Часто ищут</p>
              <div className="flex flex-wrap gap-2">
                {POPULAR.map((r) => (
                  <button key={r} onClick={() => { setQ(r); setOpen(true) }} className="rounded-full bg-basil-soft px-3 py-1.5 text-sm text-basil-deep hover:bg-lime">{r}</button>
                ))}
              </div>
            </div>
          )}
          {n && hits.length === 0 && cats.length === 0 && (
            <div className="p-5 text-center text-[15px] text-muted">По запросу «{q}» ничего нет. Попробуйте другое слово, например «сыр».</div>
          )}
          {cats.map((c) => (
            <a key={c.id} href={`#catalog-${c.id}`} onClick={() => { patch({ q: '' }); setOpen(false) }} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-[#F6F5EF]">
              <span className="grid h-11 w-11 place-items-center rounded-xl" style={{ background: c.tint }}><img src={imgSrc(c.img)} alt="" className="h-7 w-7" /></span>
              <span className="text-[15px]">Категория: <b className="font-semibold">{c.name}</b></span>
            </a>
          ))}
          {hits.map((p, i) => (
            <div key={p.id} role="option" aria-selected={i === hi} className={cx('flex items-center gap-3 rounded-2xl p-2', i === hi ? 'bg-basil-soft' : 'hover:bg-[#F6F5EF]')}>
              <button onClick={() => { openQuick(p.id); setOpen(false) }} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#F4F3EC]"><Photo p={p} className={p.photo ? 'h-full w-full' : 'h-8 w-8'} /></span>
                <span className="min-w-0">
                  <span className="line-clamp-2 block text-[15px] leading-snug text-ink">{p.name}</span>
                  <span className="text-[13px] text-muted">{p.unit}</span>
                </span>
              </button>
              <span className={cx('text-[15px] font-semibold tabular-nums', p.oldPrice && 'text-tomato')}>{tenge(p.price)}</span>
              <button
                aria-label={`Добавить ${p.name} в корзину`}
                onClick={(e) => addToCart(p, (e.currentTarget.parentElement?.querySelector('img') as HTMLElement) ?? null)}
                className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-basil text-white transition hover:bg-basil-deep active:scale-90"
              >
                <Plus size={17} />
                {inCart[p.id] ? <span className="absolute -right-1 -top-1 grid h-4.5 min-w-[18px] place-items-center rounded-full bg-lime px-1 text-[11px] font-bold text-basil-deep">{inCart[p.id]}</span> : null}
              </button>
            </div>
          ))}
          {n && hits.length > 0 && (
            <button onClick={() => submit()} className="mt-1 w-full rounded-2xl bg-[#F6F5EF] p-3 text-[15px] font-semibold text-basil hover:bg-basil-soft">
              Показать все результаты
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function openQuick(id: string) { useUI.getState().quick(id) }
