import type { ListItem, Product, Store } from '../types'

export interface Stop {
  store: Store
  items: ListItem[]
}

/**
 * 最少站數採購建議：貪婪集合覆蓋。
 * 每一輪挑出能買到最多「尚未分配」品項的店，直到所有品項都有店可買。
 */
export function planStops(items: ListItem[], products: Map<string, Product>): { stops: Stop[]; orphans: ListItem[] } {
  let remaining = items.filter((i) => products.get(i.productId)?.stores.length)
  const orphans = items.filter((i) => !products.get(i.productId)?.stores.length)
  const stops: Stop[] = []

  while (remaining.length) {
    const counter = new Map<string, { store: Store; items: ListItem[] }>()
    for (const it of remaining) {
      for (const s of products.get(it.productId)!.stores) {
        const e = counter.get(s.id) ?? { store: s, items: [] }
        e.items.push(it)
        counter.set(s.id, e)
      }
    }
    const best = [...counter.values()].sort((a, b) => b.items.length - a.items.length)[0]
    stops.push(best)
    const covered = new Set(best.items)
    remaining = remaining.filter((i) => !covered.has(i))
  }
  return { stops, orphans }
}
