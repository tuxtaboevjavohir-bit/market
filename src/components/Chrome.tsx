import { useEffect, useState } from 'react'
import { Heart, Home, LayoutGrid, MapPin, Search as SearchIcon, ShoppingBag, Truck, User, X } from 'lucide-react'
import { FREE_DELIVERY_FROM, useCartTotals, useFav, useShop, useUI, useUser } from '../store'
import { useFilters, type Route } from '../lib/router'
import { cx, imgSrc, tenge } from '../lib/util'
import { Logo } from './ui'
import { Search } from './Search'

function CartButton() {
  const { count, total } = useCartTotals()
  const bump = useUI((s) => s.bump)
  const setCart = useUI((s) => s.setCart)
  return (
    <button
      onClick={() => setCart(true)}
      data-cart-target
      className={cx('relative flex h-12 items-center gap-2 rounded-full pl-4 pr-5 font-semibold transition active:scale-95', count ? 'bg-basil text-white hover:bg-basil-deep' : 'bg-[#F1F0E9] text-ink hover:bg-basil-soft')}
      aria-label={`Корзина: ${count} товаров`}
    >
      <ShoppingBag size={20} />
      <span key={bump} className={cx('tabular-nums', bump && 'animate-pop')}>{count ? tenge(total) : 'Корзина'}</span>
      {count > 0 && <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-lime px-1.5 text-xs font-bold text-basil-deep ring-2 ring-paper">{count}</span>}
    </button>
  )
}

function CatalogMenu({ onClose }: { onClose: () => void }) {
  const categories = useShop((s) => s.categories)
  const products = useShop((s) => s.products)
  const reset = useFilters((s) => s.reset)
  return (
    <div className="absolute inset-x-0 top-full z-40 hidden border-t border-line bg-paper shadow-lift animate-fade md:block" onMouseLeave={onClose}>
      <div className="mx-auto grid max-w-[1320px] grid-cols-5 gap-3 px-6 py-6">
        {categories.map((c) => (
          <a key={c.id} href={`#catalog-${c.id}`} onClick={() => { reset(); onClose() }} className="group flex items-center gap-3 rounded-2xl p-3 transition hover:bg-white hover:shadow-card">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl transition group-hover:scale-105" style={{ background: c.tint }}>
              <img src={imgSrc(c.img)} alt="" className="h-9 w-9" />
            </span>
            <span>
              <span className="block text-[15px] font-semibold leading-tight text-ink">{c.name}</span>
              <span className="text-[13px] text-muted">{products.filter((p) => p.cat === c.id).length} товаров</span>
            </span>
          </a>
        ))}
      </div>
    </div>
  )
}

export function Header({ route }: { route: Route }) {
  const [menu, setMenu] = useState(false)
  const [mSearch, setMSearch] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const favCount = useFav((s) => s.ids.length)
  const profile = useUser((s) => s.profile)
  const { subtotal } = useCartTotals()
  const left = FREE_DELIVERY_FROM - subtotal

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => { setMenu(false); setMSearch(false) }, [route])

  return (
    <>
      <div className="bg-basil-deep text-[13px] text-white/90">
        <div className="mx-auto flex h-9 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6">
          <span className="flex items-center gap-2"><Truck size={15} className="text-lime" /> Привезём за 60 минут, с 8:00 до 23:00</span>
          <span className="hidden sm:block">
            {subtotal > 0 && left > 0 ? <>До бесплатной доставки ещё <b className="text-lime">{tenge(left)}</b></> : subtotal > 0 ? <b className="text-lime">Доставка бесплатная</b> : <>Бесплатная доставка от {tenge(FREE_DELIVERY_FROM)}</>}
          </span>
        </div>
      </div>
      <header className={cx('sticky top-0 z-50 bg-paper/90 backdrop-blur-xl transition-shadow', scrolled && 'shadow-[0_1px_0_#E7E6DE,0_10px_30px_-20px_rgba(19,38,28,.4)]')}>
        <div className="relative">
          <div className="mx-auto flex h-[72px] max-w-[1320px] items-center gap-3 px-4 sm:px-6 lg:gap-5">
            <Logo />
            <button
              onClick={() => setMenu((v) => !v)}
              onMouseEnter={() => setMenu(true)}
              aria-expanded={menu}
              className={cx('hidden h-12 items-center gap-2 rounded-full px-5 font-semibold transition md:flex', menu ? 'bg-ink text-white' : 'bg-lime text-basil-deep hover:brightness-95')}
            >
              {menu ? <X size={19} /> : <LayoutGrid size={19} />} Каталог
            </button>
            <Search className="hidden flex-1 md:block" />
            <button className="hidden h-12 items-center gap-2 rounded-full px-3 text-left text-sm hover:bg-[#F1F0E9] xl:flex" onClick={() => { location.hash = 'account' }}>
              <MapPin size={18} className="text-basil" />
              <span className="max-w-[160px] leading-tight">
                <span className="block text-[12px] text-muted">Доставка</span>
                <span className="block truncate font-semibold">{profile?.address || 'Указать адрес'}</span>
              </span>
            </button>
            <div className="ml-auto flex items-center gap-1 md:ml-0">
              <button aria-label="Поиск" onClick={() => setMSearch(true)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-[#F1F0E9] md:hidden"><SearchIcon size={21} /></button>
              <a href="#favorites" aria-label="Избранное" className="relative hidden h-12 w-12 place-items-center rounded-full hover:bg-[#F1F0E9] md:grid">
                <Heart size={21} />
                {favCount > 0 && <span className="absolute right-1.5 top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-tomato px-1 text-[11px] font-bold text-white">{favCount}</span>}
              </a>
              <a href="#account" aria-label="Личный кабинет" className="hidden h-12 w-12 place-items-center rounded-full hover:bg-[#F1F0E9] md:grid">
                {profile ? <span className="grid h-9 w-9 place-items-center rounded-full bg-basil font-display text-sm text-white">{profile.name.slice(0, 1).toUpperCase()}</span> : <User size={21} />}
              </a>
              <div className="hidden md:block"><CartButton /></div>
            </div>
          </div>
          {menu && <CatalogMenu onClose={() => setMenu(false)} />}
        </div>
      </header>

      {mSearch && (
        <div className="fixed inset-0 z-[70] bg-paper p-4 animate-fade md:hidden">
          <div className="flex items-start gap-2">
            <Search className="flex-1" autoFocus />
            <button onClick={() => setMSearch(false)} className="h-12 px-2 font-semibold text-basil">Отмена</button>
          </div>
        </div>
      )}
    </>
  )
}

export function TabBar({ route }: { route: Route }) {
  const { count } = useCartTotals()
  const bump = useUI((s) => s.bump)
  const setCart = useUI((s) => s.setCart)
  const favCount = useFav((s) => s.ids.length)
  const items = [
    { href: '#home', label: 'Главная', icon: Home, on: route.page === 'home' },
    { href: '#catalog', label: 'Каталог', icon: LayoutGrid, on: route.page === 'catalog' },
    { href: '#favorites', label: 'Избранное', icon: Heart, on: route.page === 'favorites', badge: favCount },
    { href: '#account', label: 'Профиль', icon: User, on: route.page === 'account' },
  ]
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" aria-label="Основная навигация">
      <div className="mx-auto grid h-[68px] max-w-md grid-cols-5 items-center px-2">
        {items.slice(0, 2).map((it) => <Tab key={it.href} {...it} />)}
        <div className="grid place-items-center">
          <button
            onClick={() => setCart(true)}
            data-cart-target
            aria-label={`Корзина: ${count} товаров`}
            className={cx('relative -mt-7 grid h-16 w-16 place-items-center rounded-full shadow-lift ring-4 ring-paper transition active:scale-90', count ? 'bg-basil text-white' : 'bg-lime text-basil-deep')}
          >
            <ShoppingBag size={24} />
            {count > 0 && <span key={bump} className="absolute -right-0.5 -top-0.5 grid h-6 min-w-6 place-items-center rounded-full bg-lime px-1.5 text-xs font-bold text-basil-deep ring-2 ring-paper animate-pop">{count}</span>}
          </button>
        </div>
        {items.slice(2).map((it) => <Tab key={it.href} {...it} />)}
      </div>
    </nav>
  )
}

function Tab({ href, label, icon: Icon, on, badge }: { href: string; label: string; icon: typeof Home; on: boolean; badge?: number }) {
  return (
    <a href={href} className={cx('relative flex flex-col items-center gap-1 py-1 text-[11px] font-medium transition', on ? 'text-basil' : 'text-muted')}>
      <Icon size={22} strokeWidth={on ? 2.4 : 2} />
      {label}
      {badge ? <span className="absolute right-[22%] top-0 grid h-4 min-w-4 place-items-center rounded-full bg-tomato px-1 text-[10px] font-bold text-white">{badge}</span> : null}
    </a>
  )
}

export function Footer() {
  const categories = useShop((s) => s.categories)
  return (
    <footer className="mt-20 bg-basil-deep text-white/80">
      <div className="mx-auto max-w-[1320px] px-4 pb-28 pt-14 sm:px-6 md:pb-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Logo light />
            <p className="mt-4 max-w-xs text-[15px] leading-relaxed">Продукты от фермеров и проверенных поставщиков. Собираем заказ при вас — привозим за час.</p>
            <p className="mt-6 text-[13px] text-white/50">© {new Date().getFullYear()} Сочно. Демо-магазин.</p>
          </div>
          <div>
            <h4 className="mb-4 font-semibold text-white">Каталог</h4>
            <ul className="space-y-2.5 text-[15px]">
              {categories.slice(0, 6).map((c) => <li key={c.id}><a href={`#catalog-${c.id}`} className="hover:text-lime">{c.name}</a></li>)}
            </ul>
          </div>
          <div>
            <h4 className="mb-4 font-semibold text-white">Покупателям</h4>
            <ul className="space-y-2.5 text-[15px]">
              <li><a href="#account" className="hover:text-lime">Мои заказы</a></li>
              <li><a href="#favorites" className="hover:text-lime">Избранное</a></li>
              <li><a href="#catalog-deals" className="hover:text-lime">Акции</a></li>
              <li><a href="#home" onClick={() => setTimeout(() => document.getElementById('delivery')?.scrollIntoView({ behavior: 'smooth' }), 50)} className="hover:text-lime">Доставка и оплата</a></li>
              <li><a href="#admin" className="hover:text-lime">Для владельца магазина</a></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-4 font-semibold text-white">Связаться</h4>
            <p className="font-display text-xl text-white">+7 700 000 00 00</p>
            <p className="mt-1 text-[15px]">Ежедневно с 8:00 до 23:00</p>
            <p className="mt-3 text-[15px]">hello@sochno.kz</p>
            <div className="mt-5 flex flex-wrap gap-2 text-[13px]">
              {['Kaspi', 'Visa', 'Mastercard', 'Наличные'].map((m) => <span key={m} className="rounded-full bg-white/10 px-3 py-1.5">{m}</span>)}
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
