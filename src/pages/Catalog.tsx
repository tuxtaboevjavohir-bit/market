import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react'
import { useShop } from '../store'
import { inCat, KIND_TITLE, sizeOf, SIZE_ORDER } from '../data/catalog'
import { DEFAULT_FILTERS, useFilters, type SortKey } from '../lib/router'
import { cx, norm, pct, picSrc, plural, tenge } from '../lib/util'
import { Button, CardSkeleton, Empty, Modal } from '../components/ui'
import { Grid, ProductCard } from '../components/ProductCard'

const SORTS: { k: SortKey; label: string }[] = [
  { k: 'popular', label: 'Сначала популярные' },
  { k: 'cheap', label: 'Сначала дешевле' },
  { k: 'expensive', label: 'Сначала дороже' },
  { k: 'new', label: 'Сначала новинки' },
  { k: 'discount', label: 'По размеру скидки' },
  { k: 'rating', label: 'По рейтингу' },
]
const PAGE = 20

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-3 py-2 text-left text-[15px]">
      {label}
      <span className={cx('relative h-7 w-12 shrink-0 rounded-full transition', on ? 'bg-basil' : 'bg-[#DEDDD4]')}>
        <span className={cx('absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-6' : 'left-1')} />
      </span>
    </button>
  )
}

function Checks({ title, items, on, set }: { title: string; items: [string, number][]; on: string[]; set: (v: string[]) => void }) {
  if (items.length < 2) return null
  return (
    <div>
      <h3 className="mb-3 font-semibold">{title}</h3>
      <div className="space-y-1">
        {items.map(([v, n]) => {
          const active = on.includes(v)
          return (
            <label key={v} className="flex cursor-pointer items-center gap-3 rounded-lg py-1.5 text-[15px]">
              <input type="checkbox" checked={active} onChange={() => set(active ? on.filter((x) => x !== v) : [...on, v])} className="h-5 w-5 rounded accent-[#2F6F61]" />
              <span className="flex-1">{v}</span><span className="text-sm text-muted">{n}</span>
            </label>
          )
        })}
      </div>
    </div>
  )
}

function FilterPanel({ cat, bounds, brands, kinds, sizes }: { cat?: string; bounds: [number, number]; brands: [string, number][]; kinds: [string, number][]; sizes: [string, number][] }) {
  const f = useFilters()
  const categories = useShop((s) => s.categories)
  const [lo, hi] = bounds
  const min = f.min ?? lo, max = f.max ?? hi
  return (
    <div className="space-y-7">
      <div>
        <h3 className="mb-3 font-semibold">Категории</h3>
        <ul className="space-y-0.5">
          <li><a href="#catalog" className={cx('flex items-center gap-3 rounded-xl px-2 py-1.5 text-[15px] hover:bg-white', !cat && 'bg-white font-semibold shadow-card')}>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-basil-soft text-xs font-bold text-basil">все</span> Все товары</a></li>
          {categories.map((c) => (
            <li key={c.id}><a href={`#catalog-${c.id}`} className={cx('flex items-center gap-3 rounded-xl px-2 py-1.5 text-[15px] hover:bg-white', cat === c.id && 'bg-white font-semibold shadow-card')}>
              <img src={picSrc(c.img)} alt="" className="h-8 w-8 rounded-lg object-cover" />{c.name}</a></li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-3 font-semibold">Цена, ₸</h3>
        <div className="flex items-center gap-2">
          <input type="number" inputMode="numeric" aria-label="Цена от" value={f.min ?? ''} placeholder={String(lo)} onChange={(e) => f.patch({ min: e.target.value ? +e.target.value : null })} className="h-11 w-full rounded-xl bg-white px-3 text-base ring-1 ring-line outline-none focus:ring-2 focus:ring-basil" />
          <span className="text-muted">—</span>
          <input type="number" inputMode="numeric" aria-label="Цена до" value={f.max ?? ''} placeholder={String(hi)} onChange={(e) => f.patch({ max: e.target.value ? +e.target.value : null })} className="h-11 w-full rounded-xl bg-white px-3 text-base ring-1 ring-line outline-none focus:ring-2 focus:ring-basil" />
        </div>
        <div className="range relative mt-4 h-6">
          <div className="absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-[#DEDDD4]" />
          <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-basil" style={{ left: `${((min - lo) / (hi - lo)) * 100}%`, right: `${100 - ((max - lo) / (hi - lo)) * 100}%` }} />
          <input type="range" aria-label="Минимальная цена" min={lo} max={hi} step={50} value={min} onChange={(e) => f.patch({ min: Math.min(+e.target.value, max - 50) })} />
          <input type="range" aria-label="Максимальная цена" min={lo} max={hi} step={50} value={max} onChange={(e) => f.patch({ max: Math.max(+e.target.value, min + 50) })} />
        </div>
      </div>

      <div className="divide-y divide-line">
        <Toggle label="Только со скидкой" on={f.deals} onChange={(deals) => f.patch({ deals })} />
        {cat !== 'baby' && <Toggle label="Подходит для детей" on={f.kids} onChange={(kids) => f.patch({ kids })} />}
      </div>

      <Checks title={(cat && KIND_TITLE[cat as keyof typeof KIND_TITLE]) || 'Тип'} items={kinds} on={f.kinds} set={(kinds) => f.patch({ kinds })} />
      <Checks title="Объём / вес" items={sizes} on={f.sizes} set={(sizes) => f.patch({ sizes })} />

      <Checks title="Бренд" items={brands} on={f.brands} set={(brands) => f.patch({ brands })} />
    </div>
  )
}

export default function Catalog({ cat }: { cat?: string }) {
  const products = useShop((s) => s.products)
  const categories = useShop((s) => s.categories)
  const f = useFilters()
  const [loading, setLoading] = useState(true)
  const [sheet, setSheet] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const [limit, setLimit] = useState(PAGE)

  const isDeals = cat === 'deals'
  const category = categories.find((c) => c.id === cat)
  const deals = f.deals || isDeals

  // Короткая загрузка при смене раздела и фильтров — как при запросе к API
  const key = JSON.stringify([cat, f.q, f.sort, f.min, f.max, f.deals, f.kids, f.brands, f.kinds, f.sizes])
  useEffect(() => { setLoading(true); setLimit(PAGE); const t = setTimeout(() => setLoading(false), 320); return () => clearTimeout(t) }, [key])

  const base = useMemo(() => products.filter((p) => (category ? inCat(p, category.id) : true)), [products, category])
  const bounds = useMemo<[number, number]>(() => {
    const ps = base.map((p) => p.price)
    return ps.length ? [Math.floor(Math.min(...ps) / 50) * 50, Math.ceil(Math.max(...ps) / 50) * 50] : [0, 1000]
  }, [base])
  useEffect(() => { f.patch({ kinds: [], sizes: [], brands: [] }) }, [cat]) // eslint-disable-line react-hooks/exhaustive-deps
  const count = (vals: (string | null | undefined)[]) => {
    const m = new Map<string, number>()
    for (const v of vals) if (v) m.set(v, (m.get(v) ?? 0) + 1)
    return [...m.entries()]
  }
  const brands = useMemo(() => count(base.map((p) => p.brand)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])), [base])
  const kinds = useMemo(() => (category && category.id !== 'baby' ? count(base.map((p) => p.kind)).sort((a, b) => b[1] - a[1]) : []), [base, category])
  const sizes = useMemo(() => count(base.map(sizeOf)).sort((a, b) => SIZE_ORDER.indexOf(a[0]) - SIZE_ORDER.indexOf(b[0])), [base])

  const list = useMemo(() => {
    const q = norm(f.q)
    const r = base.filter((p) =>
      (!q || norm(p.name).includes(q) || norm(p.brand).includes(q)) &&
      (f.min == null || p.price >= f.min) && (f.max == null || p.price <= f.max) &&
      (!deals || !!p.oldPrice) && (!f.kids || p.tags.includes('kids')) &&
      (!f.brands.length || f.brands.includes(p.brand)) &&
      (!f.kinds.length || (!!p.kind && f.kinds.includes(p.kind))) &&
      (!f.sizes.length || f.sizes.includes(sizeOf(p) ?? '')))
    const by: Record<SortKey, (a: typeof r[0], b: typeof r[0]) => number> = {
      popular: (a, b) => b.sold - a.sold,
      cheap: (a, b) => a.price - b.price,
      expensive: (a, b) => b.price - a.price,
      new: (a, b) => +new Date(b.added) - +new Date(a.added),
      discount: (a, b) => pct(b.price, b.oldPrice) - pct(a.price, a.oldPrice),
      rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
    }
    return r.sort(by[f.sort])
  }, [base, f, deals])

  const chips: { label: string; clear: () => void }[] = []
  if (f.q) chips.push({ label: `«${f.q}»`, clear: () => f.patch({ q: '' }) })
  if (f.min != null || f.max != null) chips.push({ label: `${tenge(f.min ?? bounds[0])} — ${tenge(f.max ?? bounds[1])}`, clear: () => f.patch({ min: null, max: null }) })
  if (f.deals) chips.push({ label: 'Со скидкой', clear: () => f.patch({ deals: false }) })
  if (f.kids) chips.push({ label: 'Для детей', clear: () => f.patch({ kids: false }) })
  f.kinds.forEach((k) => chips.push({ label: k, clear: () => f.patch({ kinds: f.kinds.filter((x) => x !== k) }) }))
  f.sizes.forEach((k) => chips.push({ label: k, clear: () => f.patch({ sizes: f.sizes.filter((x) => x !== k) }) }))
  f.brands.forEach((b) => chips.push({ label: b, clear: () => f.patch({ brands: f.brands.filter((x) => x !== b) }) }))
  const activeCount = chips.length

  const title = f.q ? `Поиск: ${f.q}` : isDeals ? 'Акции и скидки' : category?.name ?? 'Все товары'

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 sm:px-6 sm:pt-8">
      {category && (
        <div className="relative mb-6 overflow-hidden rounded-[28px] p-6 sm:p-8" style={{ background: category.tint }}>
          <p className="text-sm font-medium" style={{ color: category.deep }}><a href="#catalog" className="hover:underline">Каталог</a> / {category.short}</p>
          <h1 className="mt-2 max-w-[70%] font-display text-[28px] font-semibold leading-tight sm:text-[40px]">{category.name}</h1>
          <p className="mt-1 text-ink/70">{base.length} {plural(base.length, 'товар', 'товара', 'товаров')}</p>
          <img src={picSrc(category.img)} alt="" className="absolute bottom-4 right-4 h-24 w-24 rotate-3 rounded-3xl bg-white object-contain p-2 shadow-lift sm:bottom-6 sm:right-8 sm:h-36 sm:w-36" />
        </div>
      )}
      {!category && (
        <div className="mb-6">
          <h1 className="font-display text-[28px] font-semibold leading-tight sm:text-[36px]">{title}</h1>
          <div className="no-bar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 lg:hidden">
            {categories.map((c) => (
              <a key={c.id} href={`#catalog-${c.id}`} className="flex shrink-0 items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-4 text-sm font-medium shadow-card">
                <img src={picSrc(c.img)} alt="" className="h-8 w-8 rounded-full object-cover" />{c.short}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-[96px] max-h-[calc(100vh-110px)] overflow-y-auto pb-6 pr-1 no-bar">
            <FilterPanel cat={cat} bounds={bounds} brands={brands} kinds={kinds} sizes={sizes} />
          </div>
        </aside>

        <div>
          <div className="sticky top-[72px] z-30 -mx-4 mb-4 flex items-center gap-2 bg-paper/90 px-4 py-2 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-0">
            <button onClick={() => setSheet(true)} className="flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[15px] font-semibold shadow-card lg:hidden">
              <SlidersHorizontal size={17} /> Фильтры {activeCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-basil px-1 text-xs text-white">{activeCount}</span>}
            </button>
            <p className="hidden text-[15px] text-muted lg:block">{loading ? 'Ищем…' : `Найдено ${list.length} ${plural(list.length, 'товар', 'товара', 'товаров')}`}</p>
            <div className="relative ml-auto">
              <button onClick={() => setSortOpen((v) => !v)} aria-expanded={sortOpen} className="flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[15px] font-medium shadow-card">
                {SORTS.find((s) => s.k === f.sort)?.label} <ChevronDown size={16} className={cx('transition', sortOpen && 'rotate-180')} />
              </button>
              {sortOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setSortOpen(false)} />
                  <ul className="absolute right-0 top-[calc(100%+6px)] z-20 w-60 rounded-2xl bg-white p-1.5 shadow-lift ring-1 ring-line animate-rise">
                    {SORTS.map((s) => (
                      <li key={s.k}><button onClick={() => { f.patch({ sort: s.k }); setSortOpen(false) }} className={cx('w-full rounded-xl px-3 py-2.5 text-left text-[15px] hover:bg-[#F6F5EF]', f.sort === s.k && 'font-semibold text-basil')}>{s.label}</button></li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {chips.map((c) => (
                <button key={c.label} onClick={c.clear} className="inline-flex items-center gap-1.5 rounded-full bg-basil-soft px-3 py-1.5 text-sm font-medium text-basil-deep hover:bg-lime">{c.label} <X size={14} /></button>
              ))}
              <button onClick={() => f.patch({ ...DEFAULT_FILTERS, sort: f.sort })} className="px-2 text-sm font-medium text-muted underline-offset-2 hover:underline">Сбросить всё</button>
            </div>
          )}

          {loading ? (
            <Grid>{Array.from({ length: 10 }).map((_, i) => <CardSkeleton key={i} />)}</Grid>
          ) : list.length === 0 ? (
            <Empty img="1f50d" title="Ничего не нашлось" text="Попробуйте убрать часть фильтров или поискать другим словом." action={<Button onClick={() => f.patch({ ...DEFAULT_FILTERS })}>Сбросить фильтры</Button>} />
          ) : (
            <>
              <Grid>{list.slice(0, limit).map((p) => <ProductCard key={p.id} p={p} className="animate-rise" />)}</Grid>
              {list.length > limit && (
                <div className="mt-8 text-center">
                  <Button variant="ghost" size="lg" onClick={() => setLimit((l) => l + PAGE)}>Показать ещё {Math.min(PAGE, list.length - limit)}</Button>
                  <p className="mt-2 text-sm text-muted">Показано {limit} из {list.length}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Modal open={sheet} onClose={() => setSheet(false)} label="Фильтры">
        <div className="p-6 pt-4">
          <h2 className="mb-5 font-display text-xl font-semibold">Фильтры</h2>
          <FilterPanel cat={cat} bounds={bounds} brands={brands} kinds={kinds} sizes={sizes} />
        </div>
        <div className="sticky bottom-0 flex gap-2 border-t border-line bg-paper p-4">
          <Button variant="ghost" className="flex-1" onClick={() => f.patch({ ...DEFAULT_FILTERS, sort: f.sort })}>Сбросить</Button>
          <Button className="flex-[2]" onClick={() => setSheet(false)}>Показать {list.length}</Button>
        </div>
      </Modal>
    </div>
  )
}
