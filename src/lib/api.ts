/**
 * Связь с сервером (server/index.mjs).
 *
 *   GET    /api/catalog            → { products, categories }
 *   POST   /api/login {password}   → { token }
 *   PUT    /api/products/:id       → Product          (админ)
 *   PUT    /api/products  [..]     → массовое сохранение (админ)
 *   DELETE /api/products/:id                          (админ)
 *   PUT    /api/categories/:id     → Category         (админ)
 *   POST   /api/orders             → Order            (оформление)
 *   GET    /api/orders             → Order[]          (админ)
 *   PATCH  /api/orders/:id {status}                   (админ)
 *
 * Если сервера нет (сайт открыт как статика), магазин работает на встроенном
 * каталоге, а заказы и правки сохраняются только в этом браузере.
 */
import type { Category, Product } from '../data/catalog'
import { safeStorage } from './util'

const TOKEN_KEY = 'gulmar-admin-token'

export const auth = {
  get: () => safeStorage.getItem(TOKEN_KEY),
  set: (t: string | null) => (t ? safeStorage.setItem(TOKEN_KEY, t) : safeStorage.removeItem(TOKEN_KEY)),
}

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message) }
}

async function call<T>(method: string, url: string, body?: unknown, admin = false): Promise<T> {
  if (!navigator.onLine) throw new ApiError('Нет подключения к интернету. Проверьте сеть и попробуйте снова.', 0)
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (admin) { const t = auth.get(); if (t) headers.authorization = `Bearer ${t}` }
  let r: Response
  try {
    r = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError('Сервер не отвечает. Попробуйте ещё раз через минуту.', 0)
  }
  const data = await r.json().catch(() => ({}))
  if (!r.ok) {
    if (r.status === 401 && admin) auth.set(null)
    throw new ApiError(data.error || `Ошибка ${r.status}`, r.status)
  }
  return data as T
}

/** Есть ли сервер. Определяется при загрузке каталога. */
export let online = false

export async function loadCatalog(retry = 2): Promise<{ products: Product[]; categories: Category[] } | null> {
  if (location.protocol === 'file:') return null
  try {
    const r = await fetch('./api/catalog', { headers: { accept: 'application/json' } })
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return null
    const data = await r.json()
    if (!Array.isArray(data.products)) return null
    online = true
    return data
  } catch {
    if (retry > 0) { await new Promise((r) => setTimeout(r, 2000)); return loadCatalog(retry - 1) }
    return null
  }
}

export const api = {
  login: (password: string) => call<{ token: string }>('POST', './api/login', { password }),
  saveProduct: (p: Product) => call<Product>('PUT', `./api/products/${encodeURIComponent(p.id)}`, p, true),
  saveMany: (ps: Product[]) => call<{ ok: true }>('PUT', './api/products', ps, true),
  deleteProduct: (id: string) => call<{ ok: true }>('DELETE', `./api/products/${encodeURIComponent(id)}`, undefined, true),
  saveCategory: (c: Category) => call<Category>('PUT', `./api/categories/${encodeURIComponent(c.id)}`, c, true),
  placeOrder: <T>(o: unknown) => call<T>('POST', './api/orders', o),
  orders: <T>() => call<T[]>('GET', './api/orders', undefined, true),
  setStatus: (id: string, status: string) => call<{ ok: true }>('PATCH', `./api/orders/${encodeURIComponent(id)}`, { status }, true),
  telegram: () => call<{ enabled: boolean; chats: number; bot: string | null }>('GET', './api/telegram', undefined, true),
}
