/**
 * Слой интеграции с бэкендом.
 *
 * Сейчас всё работает локально (демо-данные + localStorage), чтобы сайт был
 * полностью интерактивным без сервера. Для продакшена замените тела функций
 * на fetch() к своему API — компоненты менять не придётся.
 *
 *   GET    /api/products            → Product[]
 *   POST   /api/products            → Product          (админ)
 *   PATCH  /api/products/:id        → Product          (админ)
 *   DELETE /api/products/:id                           (админ)
 *   POST   /api/orders              → Order            (оформление)
 *   GET    /api/orders?mine=1       → Order[]          (кабинет)
 *   PATCH  /api/orders/:id {status} → Order            (админ)
 *   POST   /api/auth/otp            → вход по SMS-коду
 *   POST   /api/payments/kaspi      → ссылка на оплату Kaspi
 */

export const API_URL = import.meta.env.VITE_API_URL as string | undefined

/** Имитация сети, чтобы были видны состояния загрузки. */
export const latency = (ms = 450) => new Promise<void>((r) => setTimeout(r, ms))

/** Имитация ошибки сети с заданной вероятностью — для проверки обработки ошибок. */
export async function submitOrder<T>(order: T): Promise<T> {
  await latency(900)
  if (!navigator.onLine) throw new Error('Нет подключения к интернету. Проверьте сеть и попробуйте снова.')
  // return (await fetch(`${API_URL}/orders`, { method: 'POST', body: JSON.stringify(order) })).json()
  return order
}
