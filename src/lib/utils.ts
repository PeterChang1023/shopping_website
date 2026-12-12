import type { Product, Shade } from '../types'

/** 所有 public/ 下的資源都必須加上 BASE_URL，避免 GitHub Pages 子路徑破圖 */
export function asset(path?: string): string {
  if (!path) return ''
  if (/^(https?:|data:)/.test(path)) return path
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}

export const shadeKey = (s: Shade) => s.code || s.jpName

export const yen = (n: number) => `¥${Math.round(n).toLocaleString('ja-JP')}`
export const twd = (jpy: number, rate: number) => `NT$${Math.round(jpy * rate).toLocaleString('zh-TW')}`

export function findShade(p: Product, key: string): Shade | undefined {
  return p.shades.find((s) => shadeKey(s) === key)
}

export const mapsSearchUrl = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`

export function mapsDirUrl(origin: string, stops: string[]): string {
  const dest = stops[stops.length - 1]
  const waypoints = stops.slice(0, -1)
  const params = new URLSearchParams({ api: '1', destination: dest, travelmode: 'walking' })
  if (origin) params.set('origin', origin)
  if (waypoints.length) params.set('waypoints', waypoints.join('|'))
  return `https://www.google.com/maps/dir/?${params.toString()}`
}

/** 簡易模糊比對：所有關鍵字（以空白分隔）都要出現在 haystack 中 */
export function fuzzyMatch(haystack: string, query: string): boolean {
  const norm = (s: string) => s.toLowerCase().normalize('NFKC').replace(/\s+/g, '')
  const h = norm(haystack)
  return query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .every((t) => h.includes(norm(t)))
}

/**
 * 品項價格：品項有自己的價格就用品項的，否則用商品價格。
 * 品項只有含稅價時，未稅價依商品本身的稅率比例換算（食品 8%、一般 10%）。
 */
export function priceOf(p: Product, s?: Shade) {
  if (s?.priceJpyTaxIn === undefined) return { taxIn: p.priceJpyTaxIn, taxFree: p.priceJpyTaxFree }
  const ratio = p.priceJpyTaxFree / p.priceJpyTaxIn
  return { taxIn: s.priceJpyTaxIn, taxFree: s.priceJpyTaxFree ?? Math.round(s.priceJpyTaxIn * ratio) }
}

/** 系列最低價（卡片顯示「¥x 起」用） */
export function priceRange(p: Product) {
  const prices = p.shades.map((s) => s.priceJpyTaxIn ?? p.priceJpyTaxIn)
  const min = prices.length ? Math.min(...prices) : p.priceJpyTaxIn
  const max = prices.length ? Math.max(...prices) : p.priceJpyTaxIn
  return { min, varies: min !== max }
}

export const facetValues = (p: Product, f: 'type' | 'region' | 'brand'): string[] =>
  f === 'type' ? [p.type] : f === 'brand' ? [p.brand] : p.regions ?? []

export const FACET_LABEL = { type: '分類', region: '地區', brand: '品牌' } as const
