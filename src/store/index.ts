import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { CATEGORIES, SEED_PRODUCTS, type Category, type Product } from '../data/catalog'
import { safeStorage, uid } from '../lib/util'
import { api, loadCatalog, online } from '../lib/api'

const latency = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

const storage = createJSONStorage(() => safeStorage)

export const FREE_DELIVERY_FROM = 10000
export const DELIVERY_FEE = 990

export type OrderStatus = 'new' | 'assembling' | 'delivering' | 'done' | 'cancelled'
export const STATUS: Record<OrderStatus, { label: string; tone: string }> = {
  new: { label: 'Новый', tone: 'bg-amber-100 text-amber-900' },
  assembling: { label: 'Собирается', tone: 'bg-sky-100 text-sky-900' },
  delivering: { label: 'В пути', tone: 'bg-violet-100 text-violet-900' },
  done: { label: 'Доставлен', tone: 'bg-basil-soft text-basil-deep' },
  cancelled: { label: 'Отменён', tone: 'bg-stone-200 text-stone-700' },
}

export interface OrderLine { id: string; name: string; img: string; price: number; qty: number; unit: string }
export interface Order {
  id: string
  createdAt: string
  lines: OrderLine[]
  subtotal: number
  delivery: number
  discount: number
  total: number
  customer: { name: string; phone: string; address: string; apt?: string; comment?: string }
  slot: string
  payment: 'kaspi' | 'card' | 'cash'
  status: OrderStatus
  mine?: boolean
}

/* ─────────── Каталог (с сервера; редактируется в админке) ─────────── */

interface ShopState {
  products: Product[]
  categories: Category[]
  /** Заказы магазина — загружаются в админке с сервера. */
  orders: Order[]
  /** Заказы этого покупателя — хранятся в его браузере. */
  myOrders: Order[]
  loaded: boolean
  load: () => Promise<void>
  loadOrders: () => Promise<void>
  upsertProduct: (p: Product) => Promise<Product>
  upsertMany: (ps: Product[]) => Promise<void>
  deleteProduct: (id: string) => Promise<void>
  updateCategory: (c: Category) => Promise<void>
  placeOrder: (o: Order, promo: string | null) => Promise<Order>
  setStatus: (id: string, s: OrderStatus) => Promise<void>
}

const replace = <T extends { id: string }>(list: T[], x: T, front = true) => {
  const i = list.findIndex((y) => y.id === x.id)
  if (i < 0) return front ? [x, ...list] : [...list, x]
  const next = list.slice(); next[i] = x
  return next
}

export const useShop = create<ShopState>()(
  persist(
    (set, get) => ({
      products: SEED_PRODUCTS,
      categories: CATEGORIES,
      orders: [],
      myOrders: [],
      loaded: false,
      load: async () => {
        const data = await loadCatalog()
        if (data) set({ products: data.products, categories: data.categories.length ? data.categories : CATEGORIES })
        set({ loaded: true })
      },
      loadOrders: async () => {
        if (!online) return set({ orders: get().myOrders })
        set({ orders: await api.orders<Order>() })
      },
      upsertProduct: async (p) => {
        const saved = online ? await api.saveProduct(p) : p
        set((s) => ({ products: replace(s.products, saved) }))
        return saved
      },
      upsertMany: async (ps) => {
        if (online) await api.saveMany(ps)
        set((s) => ({ products: ps.reduce((acc, p) => replace(acc, p), s.products) }))
      },
      deleteProduct: async (id) => {
        if (online) await api.deleteProduct(id)
        set((s) => ({ products: s.products.filter((p) => p.id !== id) }))
      },
      updateCategory: async (c) => {
        const saved = online ? await api.saveCategory(c) : c
        set((s) => ({ categories: replace(s.categories, saved) }))
      },
      placeOrder: async (o, promo) => {
        await latency(online ? 0 : 600)
        const saved: Order = online
          ? await api.placeOrder<Order>({ lines: o.lines.map((l) => ({ id: l.id, qty: l.qty })), customer: o.customer, slot: o.slot, payment: o.payment, promo })
          : o
        const mine = { ...saved, mine: true }
        set((s) => ({ myOrders: [mine, ...s.myOrders].slice(0, 100) }))
        return mine
      },
      setStatus: async (id, status) => {
        if (online) await api.setStatus(id, status)
        set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, status } : o)) }))
      },
    }),
    { name: 'gulmar-shop-v2', storage, partialize: (s) => ({ myOrders: s.myOrders }) },
  ),
)

/* ─────────── Корзина ─────────── */

interface CartState {
  items: Record<string, number>
  promo: string | null
  add: (id: string, n?: number) => void
  set: (id: string, qty: number) => void
  remove: (id: string) => void
  clear: () => void
  applyPromo: (code: string) => boolean
}

export const PROMOS: Record<string, number> = { GULMAR10: 0.1, 'ГУЛМАР10': 0.1 }

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: {},
      promo: null,
      add: (id, n = 1) => set((s) => ({ items: { ...s.items, [id]: (s.items[id] ?? 0) + n } })),
      set: (id, qty) => set((s) => {
        const items = { ...s.items }
        if (qty <= 0) delete items[id]; else items[id] = Math.min(qty, 99)
        return { items }
      }),
      remove: (id) => set((s) => { const items = { ...s.items }; delete items[id]; return { items } }),
      clear: () => set({ items: {}, promo: null }),
      applyPromo: (code) => {
        const c = code.trim().toUpperCase()
        if (!PROMOS[c]) return false
        set({ promo: c }); return true
      },
    }),
    { name: 'gulmar-cart-v1', storage },
  ),
)

/** Итоги корзины на основе актуальных цен каталога. */
export function useCartTotals() {
  const items = useCart((s) => s.items)
  const promo = useCart((s) => s.promo)
  const products = useShop((s) => s.products)
  const lines = Object.entries(items)
    .map(([id, qty]) => ({ p: products.find((x) => x.id === id)!, qty }))
    .filter((l) => l.p)
  const count = lines.reduce((s, l) => s + l.qty, 0)
  const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0)
  const saved = lines.reduce((s, l) => s + ((l.p.oldPrice ?? l.p.price) - l.p.price) * l.qty, 0)
  const discount = promo ? Math.round(subtotal * PROMOS[promo]) : 0
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE
  return { lines, count, subtotal, saved, discount, delivery, total: subtotal - discount + delivery, promo }
}

/* ─────────── Избранное и профиль ─────────── */

export const useFav = create<{ ids: string[]; toggle: (id: string) => boolean }>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (id) => {
        const on = !get().ids.includes(id)
        set({ ids: on ? [id, ...get().ids] : get().ids.filter((x) => x !== id) })
        return on
      },
    }),
    { name: 'gulmar-fav-v1', storage },
  ),
)

export interface Profile { name: string; phone: string; address: string; apt: string }
export const useUser = create<{ profile: Profile | null; signIn: (p: Profile) => void; update: (p: Partial<Profile>) => void; signOut: () => void }>()(
  persist(
    (set, get) => ({
      profile: null,
      signIn: (profile) => set({ profile }),
      update: (p) => set({ profile: { ...(get().profile ?? { name: '', phone: '', address: '', apt: '' }), ...p } }),
      signOut: () => set({ profile: null }),
    }),
    { name: 'gulmar-user-v1', storage },
  ),
)

/* ─────────── Интерфейс (не сохраняется) ─────────── */

export interface Toast { id: string; text: string; tone?: 'ok' | 'err'; img?: string; action?: { label: string; run: () => void } }

interface UIState {
  cartOpen: boolean
  quickId: string | null
  toasts: Toast[]
  bump: number               // для анимации счётчика корзины
  setCart: (v: boolean) => void
  quick: (id: string | null) => void
  toast: (t: Omit<Toast, 'id'>) => void
  dismiss: (id: string) => void
  pulse: () => void
}

export const useUI = create<UIState>()((set, get) => ({
  cartOpen: false,
  quickId: null,
  toasts: [],
  bump: 0,
  setCart: (cartOpen) => set({ cartOpen }),
  quick: (quickId) => set({ quickId }),
  toast: (t) => {
    const id = uid()
    set({ toasts: [...get().toasts.slice(-1), { ...t, id }] })
    setTimeout(() => get().dismiss(id), 3200)
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  pulse: () => set({ bump: get().bump + 1 }),
}))

