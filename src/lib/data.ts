import { useEffect, useState } from 'react'
import type { Category, Product } from '../types'
import { asset } from './utils'

const getJson = async <T,>(path: string): Promise<T> => {
  const r = await fetch(asset(path))
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`)
  return r.json()
}

/** 讀取分頁設定與各分頁商品，並為每個商品補上 categoryId */
export function useCatalog() {
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const cats = await getJson<Category[]>('data/categories.json')
        const lists = await Promise.all(
          cats.map(async (c) => {
            const items = await getJson<Omit<Product, 'categoryId'>[]>(c.dataFile)
            return items.map((p) => ({ ...p, categoryId: c.id }) as Product)
          }),
        )
        setCategories(cats)
        setProducts(lists.flat())
      } catch (e) {
        setError(`商品資料載入失敗（${(e as Error).message}）`)
      }
    })()
  }, [])

  return { categories, products, error }
}

/** 以網址 #hash 記住目前分頁 */
export function useHashTab(defaultId: string) {
  const read = () => decodeURIComponent(location.hash.replace(/^#/, ''))
  const [tab, setTab] = useState(read)
  useEffect(() => {
    const on = () => setTab(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = (id: string) => {
    history.replaceState(null, '', `#${id}`)
    setTab(id)
  }
  return [tab || defaultId, go] as const
}
