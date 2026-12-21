import { SEED_PRODUCTS } from '../data/catalog'
const imgs = import.meta.glob('../assets/p/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const byCode: Record<string, string> = {}
for (const [k, v] of Object.entries(imgs)) byCode[k.split('/').pop()!.replace('.webp', '')] = v

/** Изображение по коду ассета или готовый URL (data:, https:). */
export const imgSrc = (img: string) => byCode[img] ?? img

const PHOTO_BY_ID: Record<string, string> = {}
for (const p of SEED_PRODUCTS) if (p.photo) PHOTO_BY_ID[p.id] = p.photo

/** Фото товара по id (для заказов и витрины). */
export const photoOf = (id: string) => PHOTO_BY_ID[id]

/** Картинка для витрины: id товара → его фото, иначе иллюстрация по коду. */
export const picSrc = (code: string) => PHOTO_BY_ID[code] ?? imgSrc(code)

const nf = new Intl.NumberFormat('ru-RU')
export const tenge = (n: number) => `${nf.format(Math.round(n))} ₸`

export const pct = (price: number, old?: number) => (old && old > price ? Math.round((1 - price / old) * 100) : 0)

export const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10, m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few
  return many
}

export const cx = (...c: (string | number | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export const uid = (p = '') => p + Math.random().toString(36).slice(2, 8).toUpperCase()

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

/** Безопасный localStorage: страница работает и без него. */
export const safeStorage = {
  getItem: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  setItem: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* квота / запрет */ } },
  removeItem: (k: string) => { try { localStorage.removeItem(k) } catch { /* */ } },
}

/** Нормализация для поиска: регистр, ё→е. */
export const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').trim()

/** Сжать загруженное изображение до квадрата 640px на белом фоне (для админки). */
export function fileToImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onerror = () => reject(new Error('Не удалось прочитать файл'))
    r.onload = () => {
      const im = new Image()
      im.onerror = () => reject(new Error('Это не изображение'))
      im.onload = () => {
        const S = 640, c = document.createElement('canvas'); c.width = c.height = S
        const k = Math.min(S / im.width, S / im.height)
        const w = im.width * k, h = im.height * k
        const g = c.getContext('2d')!
        g.fillStyle = '#fff'; g.fillRect(0, 0, S, S)
        g.drawImage(im, (S - w) / 2, (S - h) / 2, w, h)
        resolve(c.toDataURL('image/webp', 0.8))
      }
      im.src = r.result as string
    }
    r.readAsDataURL(file)
  })
}
