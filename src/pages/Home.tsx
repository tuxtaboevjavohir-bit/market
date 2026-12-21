import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Baby, Bike, Clock, PackageCheck, Plus, RefreshCcw, ShieldCheck, ShoppingBasket, Star, Timer, Truck } from 'lucide-react'
import { useCart, useFav, useShop, useUI } from '../store'
import { BRANDS } from '../data/catalog'
import { useFilters } from '../lib/router'
import { cx, imgSrc, pct, picSrc, tenge } from '../lib/util'
import { Button, CardSkeleton, SectionHead, Stepper } from '../components/ui'
import { ProductCard, Shelf, useAddToCart } from '../components/ProductCard'

const wrap = 'mx-auto max-w-[1320px] px-4 sm:px-6'

/* ─── Таймер до конца дня ─── */
function useCountdown() {
  const left = () => { const d = new Date(); const end = new Date(d); end.setHours(24, 0, 0, 0); return end.getTime() - d.getTime() }
  const [ms, setMs] = useState(left)
  useEffect(() => { const t = setInterval(() => setMs(left()), 1000); return () => clearInterval(t) }, [])
  const s = Math.floor(ms / 1000)
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0'))
}

function Countdown() {
  const [h, m, s] = useCountdown()
  return (
    <span className="inline-flex items-center gap-2 text-[15px]">
      <Timer size={16} className="text-tomato" /> До конца акции
      <span className="inline-flex gap-1 font-semibold tabular-nums text-ink">
        {[h, m, s].map((v, i) => <span key={i} className="rounded-lg bg-white px-1.5 py-0.5 shadow-card">{v}</span>)}
      </span>
    </span>
  )
}

/* ─── Hero ─── */
function eta() {
  const d = new Date(), h = d.getHours()
  if (h < 18) return 'Закажите до 18:00, привезём сегодня'
  return 'Принимаем заказы на завтра'
}

function Hero() {
  const products = useShop((s) => s.products)
  const deal = products.find((p) => p.oldPrice && p.cat === 'powder' && p.sold > 800) ?? products.find((p) => p.oldPrice) ?? products[0]
  const qty = useCart((s) => (deal ? s.items[deal.id] ?? 0 : 0))
  const setQty = useCart((s) => s.set)
  const addToCart = useAddToCart()
  const dealImg = useRef<HTMLImageElement>(null)
  return (
    <section className="relative overflow-hidden bg-basil-deep">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,rgba(232,121,91,.22),transparent_65%)]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-56 -left-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(124,196,106,.22),transparent_65%)]" />
      <div className={cx(wrap, 'relative grid grid-cols-1 items-center gap-8 py-10 md:grid-cols-[1.05fr_1fr] md:py-16 lg:py-20')}>
        <div className="animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm text-white/90 ring-1 ring-white/15">
            <span className="h-2 w-2 rounded-full bg-lime shadow-[0_0_0_4px_rgba(232,121,91,.3)]" /> {eta()}
          </span>
          <h1 className="mt-5 font-display text-[clamp(34px,5.4vw,66px)] font-semibold leading-[1.02] tracking-[-0.02em] text-white">
            Хозтовары с&nbsp;доставкой до&nbsp;двери
          </h1>
          <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-white/75">
            Порошки, гели, средства для уборки, гигиена и краски для волос — почти 500 товаров. Тяжёлые пачки по 9 кг поднимем до квартиры сами.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#catalog"><Button variant="lime" size="lg">Перейти в каталог <ArrowRight size={19} /></Button></a>
            <a href="#catalog-deals"><Button size="lg" className="bg-white/10 text-white ring-1 ring-inset ring-white/25 hover:bg-white/20">Товары со скидкой</Button></a>
          </div>
          <ul className="mt-10 grid max-w-xl grid-cols-3 gap-4 text-[13px] text-white/70 sm:text-sm">
            {[
              [Clock, 'В день заказа', 'если заказать до 18:00'],
              [Truck, 'Бесплатно', 'от 10 000 ₸'],
              [RefreshCcw, 'Заменим', 'если флакон протёк'],
            ].map(([I, t, s], i) => {
              const Icon = I as typeof Clock
              return (
                <li key={i}>
                  <Icon size={20} className="mb-2 text-peach" />
                  <b className="block text-[15px] font-semibold text-white">{t as string}</b>{s as string}
                </li>
              )
            })}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-[420px] pb-10 md:max-w-[560px]">
          <div className="grid aspect-square grid-cols-2 grid-rows-2 gap-3 sm:gap-4">
            <img src={picSrc('gf26fdd8c')} alt="Ariel Color" className="row-span-2 h-full w-full rounded-[28px] bg-white object-contain p-4 shadow-lift ring-1 ring-white/10" />
            <img src={picSrc('g5fefc2af')} alt="Fairy" className="h-full w-full rounded-[28px] bg-white object-contain p-3 shadow-lift ring-1 ring-white/10" />
            <img src={picSrc('gf837d730')} alt="Flo" className="h-full w-full rounded-[28px] bg-white object-contain p-3 shadow-lift ring-1 ring-white/10" />
          </div>
          {deal && (
            <div className="absolute bottom-0 left-[8%] w-[min(270px,80%)] rounded-3xl bg-white p-3 shadow-lift sm:left-[-6%]">
              <div className="flex items-center gap-3">
                <div className="relative h-16 w-16 shrink-0">
                  <img ref={dealImg} src={deal.photo || imgSrc(deal.img)} alt="" className="h-16 w-16 rounded-2xl bg-white object-contain ring-1 ring-line" />
                  {pct(deal.price, deal.oldPrice) > 0 && <span className="absolute -left-1.5 -top-1.5 rounded-full bg-tomato px-1.5 py-0.5 text-[11px] font-bold text-white">−{pct(deal.price, deal.oldPrice)}%</span>}
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-tomato">Цена дня</p>
                  <p className="truncate text-[14px] font-semibold leading-tight">{deal.name}</p>
                  <p className="text-[14px]"><b className="tabular-nums">{tenge(deal.price)}</b> <span className="text-[12px] text-muted line-through">{deal.oldPrice ? tenge(deal.oldPrice) : ''}</span></p>
                </div>
              </div>
              <div className="mt-2.5">
                {qty ? <Stepper size="sm" qty={qty} onChange={(n) => setQty(deal.id, n)} /> : (
                  <button onClick={() => addToCart(deal, dealImg.current)} className="flex h-8 w-full items-center justify-center gap-1 rounded-full bg-basil text-sm font-semibold text-white hover:bg-basil-deep active:scale-95"><Plus size={15} /> В корзину</button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

/* ─── Категории ─── */
function Categories() {
  const categories = useShop((s) => s.categories)
  const reset = useFilters((s) => s.reset)
  return (
    <section className={cx(wrap, 'pt-10 sm:pt-14')}>
      <SectionHead title="Категории" action={<a href="#catalog" className="rounded-full px-3 py-2 text-[15px] font-semibold text-basil hover:bg-basil-soft">Весь каталог</a>} />
      <div className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-4 sm:gap-3 lg:grid-cols-7 lg:gap-4">
        {categories.map((c, i) => (
          <a
            key={c.id}
            href={`#catalog-${c.id}`}
            onClick={reset}
            className={cx(
              'group relative flex flex-col items-center gap-2 text-center sm:block sm:overflow-hidden sm:rounded-[26px] sm:p-4 sm:text-left sm:transition sm:hover:-translate-y-1 sm:hover:shadow-lift',
              i < 2 ? 'sm:col-span-1' : '',
            )}
            style={{ ['--t' as string]: c.tint }}
          >
            <span className="absolute inset-0 hidden sm:block" style={{ background: c.tint }} />
            <img src={picSrc(c.img)} alt="" className="relative aspect-square w-full rounded-[20px] bg-white object-contain p-1.5 ring-1 ring-line sm:hidden" />
            <span className="relative block text-[12px] font-medium leading-tight text-ink sm:text-[15px] sm:font-semibold">
              <span className="sm:hidden">{c.short}</span><span className="hidden sm:inline">{c.name}</span>
            </span>
            <img src={picSrc(c.img)} alt="" className="relative mt-3 hidden aspect-square w-full rounded-2xl bg-white object-contain p-2 transition duration-500 group-hover:scale-[1.04] sm:block" />
          </a>
        ))}
      </div>
    </section>
  )
}

/* ─── Промо-баннеры ─── */
function Promos() {
  const toast = useUI((s) => s.toast)
  const copy = async () => {
    try { await navigator.clipboard.writeText('GULMAR10'); toast({ text: 'Промокод GULMAR10 скопирован' }) }
    catch { toast({ text: 'Промокод: GULMAR10 — введите его в корзине' }) }
  }
  return (
    <section className={cx(wrap, 'grid gap-3 pt-10 sm:gap-4 md:grid-cols-3')}>
      <a href="#catalog-deals" className="group relative overflow-hidden rounded-[28px] bg-tomato p-6 text-white md:col-span-1 md:min-h-[220px]">
        <p className="font-display text-[26px] font-semibold leading-tight">Скидки<br />недели</p>
        <p className="mt-2 max-w-[22ch] text-white/85">Порошки, гели и средства для уборки дешевле обычного</p>
        <span className="mt-5 inline-flex items-center gap-1 font-semibold">Смотреть <ArrowRight size={17} className="transition group-hover:translate-x-1" /></span>
        <img src={picSrc('ga0bcdc0b')} alt="" className="absolute -bottom-5 -right-5 h-36 w-36 rotate-6 rounded-3xl bg-white object-contain p-2 shadow-lift transition duration-500 group-hover:rotate-0" />
      </a>
      <a href="#catalog-baby" className="group relative overflow-hidden rounded-[28px] bg-[#FFF1DC] p-6 text-ink md:min-h-[220px]">
        <p className="font-display text-[26px] font-semibold leading-tight">Для детских<br />вещей</p>
        <p className="mt-2 max-w-[24ch] text-ink/70">Гипоаллергенные порошки, гели и кондиционеры с 0+</p>
        <span className="mt-5 inline-flex items-center gap-1 font-semibold">Смотреть подборку <ArrowRight size={17} className="transition group-hover:translate-x-1" /></span>
        <img src={picSrc('g9d7f4826')} alt="" className="absolute -bottom-5 -right-5 h-36 w-36 -rotate-6 rounded-3xl bg-white object-contain p-2 shadow-lift transition duration-500 group-hover:rotate-0" />
      </a>
      <button onClick={copy} className="group relative overflow-hidden rounded-[28px] bg-cream p-6 text-left text-basil-deep md:min-h-[220px]">
        <p className="font-display text-[26px] font-semibold leading-tight">−10% на первый заказ</p>
        <p className="mt-2 max-w-[24ch] text-basil-deep/75">Нажмите, чтобы скопировать промокод</p>
        <span className="mt-5 inline-block rounded-xl border-2 border-dashed border-basil-deep/40 px-4 py-2 font-display text-lg font-semibold tracking-wide">GULMAR10</span>
        <img src={picSrc('g2450df17')} alt="" className="absolute -bottom-5 -right-5 h-32 w-32 rotate-6 rounded-3xl bg-white object-contain p-2 shadow-lift transition duration-500 group-hover:rotate-0" />
      </button>
    </section>
  )
}

/* ─── Всё для стирки: витрина-разворот ─── */
function LaundryFeature() {
  const products = useShop((s) => s.products)
  const top = products.filter((p) => p.cat === 'powder' || p.cat === 'gel' || p.cat === 'caps').sort((a, b) => b.sold - a.sold).slice(0, 6)
  return (
    <section className={cx(wrap, 'pt-14')}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <div className="relative flex flex-col overflow-hidden rounded-[28px] bg-basil-soft p-7 sm:p-8">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-sm font-medium text-basil-deep"><Baby size={15} /> Есть детские 0+</span>
          <h2 className="mt-4 font-display text-[30px] font-semibold leading-[1.08] tracking-tight text-basil-deep">Всё для стирки</h2>
          <p className="mt-3 max-w-[30ch] text-basil-deep/75">Больше 160 порошков, гелей и капсул: Ariel, Tide, Persil, ABC, Kalyon, Doffi. Пачки по 9 и 15 кг выходят дешевле за килограмм.</p>
          <a href="#catalog-powder" className="mt-6 w-fit"><Button>Все порошки <ArrowRight size={18} /></Button></a>
          <div className="relative mt-8 h-40 lg:mt-auto">
            <img src={picSrc('g265e59c7')} alt="" className="absolute bottom-0 left-0 h-28 w-28 -rotate-6 rounded-3xl bg-white object-contain p-2 shadow-lift" />
            <img src={picSrc('gcc485bf0')} alt="" className="absolute bottom-4 left-24 h-28 w-28 rotate-3 rounded-3xl bg-white object-contain p-2 shadow-lift" />
            <img src={picSrc('gf93f3f41')} alt="" className="absolute bottom-0 left-48 h-28 w-28 rotate-6 rounded-3xl bg-white object-contain p-2 shadow-lift" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {top.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      </div>
    </section>
  )
}

/* ─── Бренды ─── */
function Brands() {
  const patch = useFilters((s) => s.patch)
  const reset = useFilters((s) => s.reset)
  return (
    <section className={cx(wrap, 'pt-14')}>
      <SectionHead title="Популярные бренды" sub="Нажмите на бренд, чтобы увидеть все его товары" />
      <div className="no-bar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0 lg:grid-cols-8">
        {BRANDS.map((b) => (
          <a key={b.name} href="#catalog" onClick={() => { reset(); patch({ brands: [b.name] }) }} className="group w-[220px] shrink-0 snap-start rounded-[24px] bg-white p-5 shadow-card transition hover:-translate-y-1 hover:shadow-lift sm:w-auto">
            <img src={picSrc(b.img)} alt="" className="h-14 w-14 rounded-2xl bg-white object-contain ring-1 ring-line transition group-hover:scale-105" />
            <p className="mt-4 font-display text-[17px] font-semibold">{b.name}</p>
            <p className="mt-1 text-[14px] leading-snug text-muted">{b.note}</p>
          </a>
        ))}
      </div>
    </section>
  )
}

/* ─── Отзывы (примеры) ─── */
const REVIEWS = [
  { name: 'Айгерим', city: 'Актау', text: 'Заказала Ariel 9 кг и гель для посуды, курьер поднял всё на пятый этаж. Таскать такие пачки самой больше не придётся.', items: ['gf26fdd8c', 'g5fefc2af'] },
  { name: 'Данияр', city: 'Актау', text: 'Беру всё для уборки раз в месяц одним заказом. Цены как в магазине, а ехать никуда не надо.', items: ['gfc97e449', 'gf837d730'] },
  { name: 'Мария', city: 'Актау', text: 'Нашла детский порошок и кондиционер для малыша в одном разделе. Удобно, что есть фильтр «для детей».', items: ['g9d7f4826', 'g87207d90'] },
]
function Reviews() {
  return (
    <section className={cx(wrap, 'pt-14')}>
      <SectionHead title="Что говорят покупатели" sub="Примеры отзывов для демо — замените на реальные из своей базы" />
      <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
        {REVIEWS.map((r) => (
          <figure key={r.name} className="flex flex-col rounded-[24px] bg-white p-6 shadow-card">
            <div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={16} className="fill-amber-400 text-amber-400" />)}</div>
            <blockquote className="mt-4 flex-1 text-[16px] leading-relaxed text-ink">{r.text}</blockquote>
            <figcaption className="mt-5 flex items-center justify-between">
              <span><b className="font-semibold">{r.name}</b> <span className="text-muted">{r.city}</span></span>
              <span className="flex -space-x-2">{r.items.map((i) => <img key={i} src={picSrc(i)} alt="" className="h-9 w-9 rounded-full bg-white object-contain ring-2 ring-white" />)}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

/* ─── Как работает доставка ─── */
function Delivery() {
  const steps = [
    { icon: ShoppingBasket, t: 'Соберите корзину', s: 'Почти 500 товаров, поиск найдёт нужный за секунду' },
    { icon: PackageCheck, t: 'Мы аккуратно упакуем', s: 'Проверим крышки и упакуем флаконы, чтобы ничего не протекло' },
    { icon: Bike, t: 'Курьер привезёт', s: 'Поднимем тяжёлые упаковки до двери, оплата Kaspi или картой' },
  ]
  return (
    <section id="delivery" className={cx(wrap, 'pt-14')}>
      <div className="overflow-hidden rounded-[32px] bg-white p-6 shadow-card sm:p-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_2fr] lg:items-center">
          <div>
            <h2 className="font-display text-[26px] font-semibold leading-tight sm:text-[30px]">Как работает доставка</h2>
            <p className="mt-3 text-muted">Доставляем ежедневно. Если упаковка пришла повреждённой, бесплатно заменим товар.</p>
            <div className="mt-5 flex items-center gap-2 text-[15px] text-basil"><ShieldCheck size={18} /> Только оригинальные товары</div>
          </div>
          <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.t} className="relative rounded-[24px] bg-[#F6F5EF] p-5">
                <span className="absolute right-4 top-4 font-display text-sm font-semibold text-muted">{i + 1}</span>
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-basil text-peach"><s.icon size={26} /></span>
                <p className="mt-4 font-semibold">{s.t}</p>
                <p className="mt-1 text-[14px] leading-snug text-muted">{s.s}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

/* ─── Подписка ─── */
function Subscribe() {
  const toast = useUI((s) => s.toast)
  const [email, setEmail] = useState('')
  const [err, setErr] = useState('')
  const [done, setDone] = useState(false)
  return (
    <section className={cx(wrap, 'pt-14')}>
      <div className="relative overflow-hidden rounded-[32px] bg-cream px-6 py-10 sm:px-12 sm:py-14">
        <div aria-hidden className="absolute inset-y-0 right-0 hidden w-[44%] md:block">
          <div className="absolute right-[-60px] top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full bg-[#EFE4D0]" />
          <img src={picSrc('g33fefa32')} alt="" className="absolute right-[36%] top-[12%] h-32 w-32 -rotate-6 rounded-3xl bg-white object-contain p-2 shadow-lift" />
          <img src={picSrc('g13dd5b83')} alt="" className="absolute right-[8%] top-[14%] h-36 w-36 rotate-3 rounded-3xl bg-white object-contain p-2 shadow-lift" />
          <img src={picSrc('gf2e8c731')} alt="" className="absolute bottom-[10%] right-[22%] h-28 w-28 rotate-6 rounded-3xl bg-white object-contain p-2 shadow-lift" />
        </div>
        <div className="relative max-w-xl">
          <h2 className="font-display text-[26px] font-semibold leading-tight text-basil-deep sm:text-[34px]">Акции раз в неделю</h2>
          <p className="mt-3 text-basil-deep/75">Подпишитесь на рассылку: одно письмо в неделю со скидками на бытовую химию и гигиену.</p>
          {done ? (
            <p className="mt-6 rounded-2xl bg-white/70 p-4 font-semibold text-basil-deep">Готово! Первое письмо придёт на {email} на этой неделе.</p>
          ) : (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                if (!/^\S+@\S+\.\S+$/.test(email)) { setErr('Проверьте адрес: в нём должны быть @ и домен, например name@mail.kz'); return }
                setErr(''); setDone(true); toast({ text: 'Вы подписались на рассылку' })
              }}
              className="mt-6 flex flex-col gap-2 sm:flex-row"
            >
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Ваш email" aria-label="Email" className="h-14 flex-1 rounded-full bg-white px-6 text-base outline-none ring-basil focus:ring-2" />
              <Button size="lg" type="submit">Подписаться</Button>
            </form>
          )}
          {err && <p className="mt-2 text-[14px] font-medium text-tomato">{err}</p>}
        </div>
      </div>
    </section>
  )
}

/* ─── Главная ─── */
export default function Home() {
  const products = useShop((s) => s.products)
  const favIds = useFav((s) => s.ids)
  const cartIds = useCart((s) => Object.keys(s.items))
  const [ready, setReady] = useState(false)
  useEffect(() => { const t = setTimeout(() => setReady(true), 350); return () => clearTimeout(t) }, [])

  const hits = useMemo(() => [...products].sort((a, b) => b.sold - a.sold).slice(0, 12), [products])
  const deals = useMemo(() => products.filter((p) => p.oldPrice).sort((a, b) => pct(b.price, b.oldPrice) - pct(a.price, a.oldPrice)).slice(0, 12), [products])
  const fresh = useMemo(() => [...products].sort((a, b) => +new Date(b.added) - +new Date(a.added)).slice(0, 12), [products])
  const recommended = useMemo(() => {
    const seen = new Set([...favIds, ...cartIds])
    const cats = new Set(products.filter((p) => seen.has(p.id)).map((p) => p.cat))
    const pool = products.filter((p) => !seen.has(p.id) && (cats.size ? cats.has(p.cat) : true))
    return pool.sort((a, b) => b.rating * Math.log(b.reviews + 1) - a.rating * Math.log(a.reviews + 1)).slice(0, 12)
  }, [products, favIds, cartIds])

  const shelf = (node: React.ReactNode) =>
    ready ? node : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{Array.from({ length: 5 }).map((_, i) => <CardSkeleton key={i} />)}</div>

  return (
    <>
      <Hero />
      <Categories />
      <Promos />
      <div className={cx(wrap, 'pt-14')}>{shelf(<Shelf title="Хиты продаж" sub="Чаще всего покупают на этой неделе" items={hits} href="#catalog" />)}</div>
      <div className={cx(wrap, 'pt-10')}>
        <div className="rounded-[32px] bg-[#FDECE6] px-4 pb-4 pt-6 sm:px-6 sm:pt-8">
          {shelf(<Shelf title="Скидки дня" sub={<Countdown />} items={deals} href="#catalog-deals" />)}
        </div>
      </div>
      <LaundryFeature />
      <div className={cx(wrap, 'pt-14')}>{shelf(<Shelf title="Новинки" sub="Появились в магазине за последние дни" items={fresh} />)}</div>
      <div className={cx(wrap, 'pt-14')}>{shelf(<Shelf title={favIds.length || cartIds.length ? 'Подобрали для вас' : 'Рекомендуем попробовать'} sub="С самыми высокими оценками покупателей" items={recommended} />)}</div>
      <Brands />
      <Delivery />
      <Reviews />
      <Subscribe />
    </>
  )
}
