import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Clock, Leaf, Plus, RefreshCcw, ShieldCheck, Star, Timer, Truck } from 'lucide-react'
import { useCart, useFav, useShop, useUI } from '../store'
import { BRANDS } from '../data/catalog'
import { useFilters } from '../lib/router'
import { cx, imgSrc, pct, tenge } from '../lib/util'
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
  if (h >= 22 || h < 7) return 'Принимаем заказы на утро, с 8:00'
  d.setMinutes(d.getMinutes() + 75, 0, 0)
  const m = Math.ceil(d.getMinutes() / 15) * 15
  d.setMinutes(m)
  return `Курьеры на линии, привезём к ${d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`
}

function Hero() {
  const products = useShop((s) => s.products)
  const deal = products.find((p) => p.id === 'p4') ?? products.find((p) => p.oldPrice) ?? products[0]
  const qty = useCart((s) => (deal ? s.items[deal.id] ?? 0 : 0))
  const setQty = useCart((s) => s.set)
  const addToCart = useAddToCart()
  const dealImg = useRef<HTMLImageElement>(null)
  const pieces = [
    { img: '1f951', cls: 'left-[6%] top-[14%] w-[22%] [animation-delay:-1s]' },
    { img: '1f353', cls: 'right-[10%] top-[4%] w-[19%] [animation-delay:-3s]' },
    { img: '1f950', cls: 'left-[34%] top-[2%] w-[20%] [animation-delay:-2s]' },
    { img: '1f345', cls: 'right-[2%] top-[40%] w-[22%] [animation-delay:-4s]' },
    { img: '1f95b', cls: 'left-[2%] top-[50%] w-[21%] [animation-delay:-5s]' },
    { img: '1f955', cls: 'left-[8%] bottom-[6%] w-[19%] [animation-delay:-2.5s]' },
  ]
  return (
    <section className="relative overflow-hidden bg-basil-deep">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,rgba(207,242,107,.28),transparent_65%)]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-56 -left-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(124,196,106,.22),transparent_65%)]" />
      <div className={cx(wrap, 'relative grid grid-cols-1 items-center gap-8 py-10 md:grid-cols-[1.05fr_1fr] md:py-16 lg:py-20')}>
        <div className="animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm text-white/90 ring-1 ring-white/15">
            <span className="h-2 w-2 rounded-full bg-lime shadow-[0_0_0_4px_rgba(207,242,107,.25)]" /> {eta()}
          </span>
          <h1 className="mt-5 font-display text-[clamp(34px,5.4vw,66px)] font-semibold leading-[1.02] tracking-[-0.02em] text-white">
            Свежие продукты к&nbsp;вашей двери за&nbsp;час
          </h1>
          <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-white/75">
            Овощи с утреннего сбора, хлеб из печи и молоко с фермы. Собираем каждый заказ вручную и проверяем сроки годности.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#catalog"><Button variant="lime" size="lg">Выбрать продукты <ArrowRight size={19} /></Button></a>
            <a href="#catalog-deals"><Button size="lg" className="bg-white/10 text-white ring-1 ring-inset ring-white/25 hover:bg-white/20">Акции недели</Button></a>
          </div>
          <ul className="mt-10 grid max-w-xl grid-cols-3 gap-4 text-[13px] text-white/70 sm:text-sm">
            {[
              [Clock, 'За 60 минут', 'или к удобному времени'],
              [Truck, 'Бесплатно', 'от 10 000 ₸'],
              [RefreshCcw, 'Заменим', 'если не понравится'],
            ].map(([I, t, s], i) => {
              const Icon = I as typeof Clock
              return (
                <li key={i}>
                  <Icon size={20} className="mb-2 text-lime" />
                  <b className="block text-[15px] font-semibold text-white">{t as string}</b>{s as string}
                </li>
              )
            })}
          </ul>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[360px] md:max-w-[540px]">
          <div className="absolute inset-[10%] rounded-full bg-lime" />
          <div className="absolute inset-[22%] rounded-full bg-[#BFE65A]" />
          {pieces.map((p) => (
            <img key={p.img} src={imgSrc(p.img)} alt="" aria-hidden className={cx('absolute animate-float drop-shadow-[0_24px_24px_rgba(0,0,0,.28)]', p.cls)} />
          ))}
          <img src={imgSrc('1f9fa')} alt="Корзина с продуктами" className="absolute left-1/2 top-1/2 w-[44%] -translate-x-1/2 -translate-y-[42%] drop-shadow-[0_30px_30px_rgba(0,0,0,.3)]" />
          {deal && (
            <div className="absolute bottom-[4%] right-0 w-[min(260px,62%)] rounded-3xl bg-white p-3 shadow-lift sm:right-[2%]">
              <div className="flex items-center gap-3">
                <div className="relative grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#FFF0C2]">
                  <img ref={dealImg} src={imgSrc(deal.img)} alt="" className="h-11 w-11" />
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
      <div className="grid grid-cols-5 gap-x-2 gap-y-4 sm:gap-3 lg:gap-4">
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
            <span className="relative grid aspect-square w-full place-items-center rounded-[20px] sm:hidden" style={{ background: c.tint }}>
              <img src={imgSrc(c.img)} alt="" className="h-3/5 w-3/5" />
            </span>
            <span className="relative block text-[12px] font-medium leading-tight text-ink sm:max-w-[80%] sm:text-[16px] sm:font-semibold">
              <span className="sm:hidden">{c.short}</span><span className="hidden sm:inline">{c.name}</span>
            </span>
            <img src={imgSrc(c.img)} alt="" className="relative ml-auto mt-3 hidden h-24 w-24 transition duration-500 group-hover:-rotate-6 group-hover:scale-110 sm:block lg:h-28 lg:w-28" />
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
    try { await navigator.clipboard.writeText('СОЧНО10'); toast({ text: 'Промокод СОЧНО10 скопирован' }) }
    catch { toast({ text: 'Промокод: СОЧНО10 — введите его в корзине' }) }
  }
  return (
    <section className={cx(wrap, 'grid gap-3 pt-10 sm:gap-4 md:grid-cols-3')}>
      <a href="#catalog-deals" className="group relative overflow-hidden rounded-[28px] bg-tomato p-6 text-white md:col-span-1 md:min-h-[220px]">
        <p className="font-display text-[26px] font-semibold leading-tight">Скидки недели<br />до −30%</p>
        <p className="mt-2 max-w-[22ch] text-white/85">Фрукты, сыры и рыба по сниженным ценам</p>
        <span className="mt-5 inline-flex items-center gap-1 font-semibold">Смотреть <ArrowRight size={17} className="transition group-hover:translate-x-1" /></span>
        <img src={imgSrc('1f34a')} alt="" className="absolute -bottom-6 -right-4 w-36 rotate-12 transition duration-500 group-hover:rotate-0 sm:w-40" />
      </a>
      <a href="#catalog-bakery" className="group relative overflow-hidden rounded-[28px] bg-[#F7E9D2] p-6 text-ink md:min-h-[220px]">
        <p className="font-display text-[26px] font-semibold leading-tight">Хлеб из печи<br />каждое утро</p>
        <p className="mt-2 max-w-[24ch] text-ink/70">Пекарня печёт с 5 утра, к завтраку уже у вас</p>
        <span className="mt-5 inline-flex items-center gap-1 font-semibold">В пекарню <ArrowRight size={17} className="transition group-hover:translate-x-1" /></span>
        <img src={imgSrc('1f956')} alt="" className="absolute -bottom-4 -right-6 w-40 -rotate-12 transition duration-500 group-hover:rotate-0" />
      </a>
      <button onClick={copy} className="group relative overflow-hidden rounded-[28px] bg-lime p-6 text-left text-basil-deep md:min-h-[220px]">
        <p className="font-display text-[26px] font-semibold leading-tight">−10% на первый заказ</p>
        <p className="mt-2 max-w-[24ch] text-basil-deep/75">Нажмите, чтобы скопировать промокод</p>
        <span className="mt-5 inline-block rounded-xl border-2 border-dashed border-basil-deep/40 px-4 py-2 font-display text-lg font-semibold tracking-wide">СОЧНО10</span>
        <img src={imgSrc('1f381')} alt="" className="absolute -bottom-3 -right-3 w-32 rotate-12 transition duration-500 group-hover:rotate-0" />
      </button>
    </section>
  )
}

/* ─── Овощи и фрукты: витрина-разворот ─── */
function FreshFeature() {
  const products = useShop((s) => s.products)
  const fresh = products.filter((p) => p.cat === 'produce').sort((a, b) => b.sold - a.sold).slice(0, 6)
  return (
    <section className={cx(wrap, 'pt-14')}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <div className="relative flex flex-col overflow-hidden rounded-[28px] bg-[#E4F2D5] p-7 sm:p-8">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-sm font-medium text-basil-deep"><Leaf size={15} /> Утренний сбор</span>
          <h2 className="mt-4 font-display text-[30px] font-semibold leading-[1.08] tracking-tight text-basil-deep">Свежие овощи и&nbsp;фрукты</h2>
          <p className="mt-3 max-w-[30ch] text-basil-deep/75">Теплицы Алматинской области в 40 минутах от склада. С грядки до вас — меньше суток.</p>
          <a href="#catalog-produce" className="mt-6 w-fit"><Button>Весь урожай <ArrowRight size={18} /></Button></a>
          <div className="relative mt-8 h-40 lg:mt-auto">
            <img src={imgSrc('1f96c')} alt="" className="absolute bottom-0 left-0 w-32 -rotate-12" />
            <img src={imgSrc('1f345')} alt="" className="absolute bottom-2 left-24 w-28" />
            <img src={imgSrc('1f955')} alt="" className="absolute bottom-0 left-44 w-28 rotate-12" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {fresh.map((p) => <ProductCard key={p.id} p={p} />)}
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
      <SectionHead title="Наши производители" sub="Работаем напрямую — без посредников и лишних складов" />
      <div className="no-bar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
        {BRANDS.map((b) => (
          <a key={b.name} href="#catalog" onClick={() => { reset(); patch({ brands: [b.name] }) }} className="group w-[220px] shrink-0 snap-start rounded-[24px] bg-white p-5 shadow-card transition hover:-translate-y-1 hover:shadow-lift sm:w-auto">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#F4F3EC] transition group-hover:bg-basil-soft"><img src={imgSrc(b.img)} alt="" className="h-9 w-9" /></span>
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
  { name: 'Айгерим', city: 'Алматы', text: 'Клубника пришла как с грядки, курьер позвонил за 10 минут. Заказываю уже третью неделю.', items: ['1f353', '1f95b'] },
  { name: 'Данияр', city: 'Алматы', text: 'Удобно, что можно выбрать время. Беру продукты на неделю по воскресеньям, всё приезжает ровно в слот.', items: ['1f969', '1f954'] },
  { name: 'Мария', city: 'Алматы', text: 'Перепутали кефир — заменили в тот же вечер без вопросов. Вот это сервис.', items: ['1f95b', '1f35e'] },
]
function Reviews() {
  return (
    <section className={cx(wrap, 'pt-14')}>
      <SectionHead title="Что говорят покупатели" sub="Примеры отзывов для демо — замените на реальные из своей базы" />
      <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
        {REVIEWS.map((r) => (
          <figure key={r.name} className="flex flex-col rounded-[24px] bg-white p-6 shadow-card">
            <div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={16} className="fill-amber-400 text-amber-400" />)}</div>
            <blockquote className="mt-4 flex-1 text-[16px] leading-relaxed text-ink">{r.text}</blockquote>
            <figcaption className="mt-5 flex items-center justify-between">
              <span><b className="font-semibold">{r.name}</b> <span className="text-muted">{r.city}</span></span>
              <span className="flex -space-x-2">{r.items.map((i) => <span key={i} className="grid h-9 w-9 place-items-center rounded-full bg-[#F4F3EC] ring-2 ring-white"><img src={imgSrc(i)} alt="" className="h-6 w-6" /></span>)}</span>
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
    { img: '1f9fa', t: 'Соберите корзину', s: 'Из 90+ продуктов, поиск найдёт любой за секунду' },
    { img: '1f95a', t: 'Мы соберём вручную', s: 'Сборщик проверит свежесть и сроки годности' },
    { img: '1f6f5', t: 'Курьер привезёт', s: 'За 60 минут или в выбранный час, оплата Kaspi или картой' },
  ]
  return (
    <section id="delivery" className={cx(wrap, 'pt-14')}>
      <div className="overflow-hidden rounded-[32px] bg-white p-6 shadow-card sm:p-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_2fr] lg:items-center">
          <div>
            <h2 className="font-display text-[26px] font-semibold leading-tight sm:text-[30px]">Как работает доставка</h2>
            <p className="mt-3 text-muted">Доставляем ежедневно с 8:00 до 23:00. Если продукт не понравится — вернём деньги или привезём замену.</p>
            <div className="mt-5 flex items-center gap-2 text-[15px] text-basil"><ShieldCheck size={18} /> Гарантия свежести на каждый заказ</div>
          </div>
          <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.t} className="relative rounded-[24px] bg-[#F6F5EF] p-5">
                <span className="absolute right-4 top-4 font-display text-sm font-semibold text-muted">{i + 1}</span>
                <img src={imgSrc(s.img)} alt="" className="h-14 w-14" />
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
      <div className="relative overflow-hidden rounded-[32px] bg-lime px-6 py-10 sm:px-12 sm:py-14">
        <div aria-hidden className="absolute inset-y-0 right-0 hidden w-[44%] md:block">
          <div className="absolute right-[-60px] top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full bg-[#BFE65A]" />
          <img src={imgSrc('1f951')} alt="" className="absolute right-[34%] top-[10%] w-32 -rotate-12 animate-float drop-shadow-[0_20px_20px_rgba(15,61,39,.25)]" />
          <img src={imgSrc('1f36f')} alt="" className="absolute right-[8%] top-[18%] w-36 rotate-6 animate-float drop-shadow-[0_20px_20px_rgba(15,61,39,.25)] [animation-delay:-2s]" />
          <img src={imgSrc('1f353')} alt="" className="absolute bottom-[8%] right-[24%] w-28 animate-float drop-shadow-[0_20px_20px_rgba(15,61,39,.25)] [animation-delay:-4s]" />
        </div>
        <div className="relative max-w-xl">
          <h2 className="font-display text-[26px] font-semibold leading-tight text-basil-deep sm:text-[34px]">Скидки приходят по средам</h2>
          <p className="mt-3 text-basil-deep/75">Подпишитесь на рассылку: одно письмо в неделю с лучшими ценами и сезонными продуктами.</p>
          {done ? (
            <p className="mt-6 rounded-2xl bg-white/70 p-4 font-semibold text-basil-deep">Готово! Первое письмо придёт на {email} в среду.</p>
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
      <div className={cx(wrap, 'pt-14')}>{shelf(<Shelf title="Хиты продаж" sub="Чаще всего кладут в корзину на этой неделе" items={hits} href="#catalog" />)}</div>
      <div className={cx(wrap, 'pt-10')}>
        <div className="rounded-[32px] bg-[#FDECE6] px-4 pb-4 pt-6 sm:px-6 sm:pt-8">
          {shelf(<Shelf title="Скидки дня" sub={<Countdown />} items={deals} href="#catalog-deals" />)}
        </div>
      </div>
      <FreshFeature />
      <div className={cx(wrap, 'pt-14')}>{shelf(<Shelf title="Новинки" sub="Появились на полках за последние дни" items={fresh} />)}</div>
      <div className={cx(wrap, 'pt-14')}>{shelf(<Shelf title={favIds.length || cartIds.length ? 'Подобрали для вас' : 'Рекомендуем попробовать'} sub="С самыми высокими оценками покупателей" items={recommended} />)}</div>
      <Brands />
      <Delivery />
      <Reviews />
      <Subscribe />
    </>
  )
}
