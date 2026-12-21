import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { CATEGORIES, SEED_PRODUCTS, type Category, type Product } from '../data/catalog'
import { safeStorage, uid } from '../lib/util'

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

/* ─────────── Каталог (редактируется в админке) ─────────── */

interface ShopState {
  products: Product[]
  categories: Category[]
  orders: Order[]
  upsertProduct: (p: Product) => void
  deleteProduct: (id: string) => void
  updateCategory: (c: Category) => void
  addOrder: (o: Order) => void
  setStatus: (id: string, s: OrderStatus) => void
  resetDemo: () => void
}

const DEMO_NAMES = ['Айгерим С.', 'Данияр К.', 'Мария П.', 'Ерлан Т.', 'Асель Н.', 'Тимур Б.', 'Камила Ж.', 'Олжас М.', 'Сауле А.', 'Игорь В.']
const DEMO_STREETS = ['пр. Абая 150', 'ул. Сатпаева 22', 'мкр. Самал-2, 58', 'ул. Толе би 101', 'пр. Достык 210', 'ул. Жандосова 34']
const SLOTS = ['Сегодня, 18:00–19:00', 'Сегодня, 19:00–20:00', 'Завтра, 10:00–11:00', 'Завтра, 12:00–13:00']

function demoOrders(): Order[] {
  const out: Order[] = []
  let seed = 7
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
  const statuses: OrderStatus[] = ['done', 'done', 'done', 'delivering', 'assembling', 'new', 'done', 'cancelled']
  for (let i = 0; i < 38; i++) {
    const n = 2 + Math.floor(rnd() * 5)
    const lines: OrderLine[] = []
    for (let j = 0; j < n; j++) {
      const p = SEED_PRODUCTS[Math.floor(rnd() * SEED_PRODUCTS.length)]
      if (lines.some((l) => l.id === p.id)) continue
      lines.push({ id: p.id, name: p.name, img: p.img, price: p.price, unit: p.unit, qty: 1 + Math.floor(rnd() * 3) })
    }
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0)
    const delivery = subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE
    const d = new Date(); d.setDate(d.getDate() - Math.floor(i / 2.6)); d.setHours(9 + Math.floor(rnd() * 12), Math.floor(rnd() * 60))
    out.push({
      id: 'S' + (10480 - i), createdAt: d.toISOString(), lines, subtotal, delivery, discount: 0, total: subtotal + delivery,
      customer: { name: DEMO_NAMES[i % DEMO_NAMES.length], phone: `+7 70${i % 8} ${100 + i * 7} ${10 + i} ${20 + i}`, address: DEMO_STREETS[i % DEMO_STREETS.length] },
      slot: SLOTS[i % SLOTS.length], payment: (['kaspi', 'card', 'cash'] as const)[i % 3],
      status: i < 4 ? statuses[(i + 3) % 8] : statuses[i % 8],
    })
  }
  return out
}

export const useShop = create<ShopState>()(
  persist(
    (set) => ({
      products: SEED_PRODUCTS,
      categories: CATEGORIES,
      orders: demoOrders(),
      upsertProduct: (p) => set((s) => {
        const i = s.products.findIndex((x) => x.id === p.id)
        if (i < 0) return { products: [p, ...s.products] }
        const next = s.products.slice(); next[i] = p
        return { products: next }
      }),
      deleteProduct: (id) => set((s) => ({ products: s.products.filter((p) => p.id !== id) })),
      updateCategory: (c) => set((s) => ({ categories: s.categories.map((x) => (x.id === c.id ? c : x)) })),
      addOrder: (o) => set((s) => ({ orders: [o, ...s.orders] })),
      setStatus: (id, status) => set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, status } : o)) })),
      resetDemo: () => set({ products: SEED_PRODUCTS, categories: CATEGORIES, orders: demoOrders() }),
    }),
    { name: 'gulmar-shop-v1', storage },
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

export const SLOT_OPTIONS = SLOTS
