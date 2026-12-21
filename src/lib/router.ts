import { useEffect, useState } from 'react'
import { create } from 'zustand'

/**
 * Простая маршрутизация на hash: #catalog, #catalog-dairy, #checkout, #order-S10481…
 * В Next.js эти маршруты переносятся в app/ один к одному.
 */
export type Route =
  | { page: 'home' }
  | { page: 'catalog'; cat?: string }
  | { page: 'favorites' }
  | { page: 'checkout' }
  | { page: 'order'; id: string }
  | { page: 'account' }
  | { page: 'admin'; tab?: string }

export function parse(hash: string): Route {
  const h = hash.replace(/^#/, '')
  if (!h || h === 'home') return { page: 'home' }
  if (h === 'catalog') return { page: 'catalog' }
  if (h.startsWith('catalog-')) return { page: 'catalog', cat: h.slice(8) }
  if (h === 'favorites') return { page: 'favorites' }
  if (h === 'checkout') return { page: 'checkout' }
  if (h.startsWith('order-')) return { page: 'order', id: h.slice(6) }
  if (h === 'account') return { page: 'account' }
  if (h === 'admin') return { page: 'admin' }
  if (h.startsWith('admin-')) return { page: 'admin', tab: h.slice(6) }
  return { page: 'home' }
}

export function go(name: string) {
  const next = '#' + name
  if (location.hash === next) { window.scrollTo({ top: 0, behavior: 'smooth' }); return }
  location.hash = name
}

export function useRoute() {
  const [r, setR] = useState<Route>(() => parse(location.hash))
  useEffect(() => {
    const on = () => { setR(parse(location.hash)); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return r
}

/** Фильтры каталога живут вне URL (адрес страницы может хранить только имя раздела). */
export type SortKey = 'popular' | 'cheap' | 'expensive' | 'new' | 'discount' | 'rating'
export interface Filters {
  q: string
  sort: SortKey
  min: number | null
  max: number | null
  deals: boolean
  kids: boolean
  brands: string[]
  kinds: string[]
  sizes: string[]
}
export const DEFAULT_FILTERS: Filters = { q: '', sort: 'popular', min: null, max: null, deals: false, kids: false, brands: [], kinds: [], sizes: [] }

export const useFilters = create<Filters & { patch: (f: Partial<Filters>) => void; reset: () => void }>()((set) => ({
  ...DEFAULT_FILTERS,
  patch: (f) => set(f),
  reset: () => set(DEFAULT_FILTERS),
}))
