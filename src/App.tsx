import { useMemo, useState } from 'react'
import { PackageOpen, ShoppingBag } from 'lucide-react'
import type { Category, Facet, ListItem, Product } from './types'
import { facetValues, findShade, fuzzyMatch, priceOf, twd, yen, FACET_LABEL } from './lib/utils'
import { useLocalStorage } from './lib/storage'
import { useJpyTwdRate } from './lib/rate'
import { findArea } from './lib/areas'
import { useCatalog, useHashTab } from './lib/data'
import { iconFor } from './lib/icons'
import CategoryTabs from './components/CategoryTabs'
import FilterBar, { type SelectFacet } from './components/FilterBar'
import ProductCard from './components/ProductCard'
import ProductModal from './components/ProductModal'
import ShopDrawer from './components/ShopDrawer'

type Filters = Record<string, string> // primary / type / region / brand

const searchText = (p: Product) =>
  [p.name, p.jpName, p.brand, p.type, ...(p.regions ?? []), ...(p.tags ?? []), ...p.shades.flatMap((s) => [s.code, s.name, s.shortName, s.jpName, s.note])]
    .filter(Boolean)
    .join(' ')

/** 依 categories.json 的順序排序選項，沒列到的排後面 */
function orderedOptions(values: string[], order: string[] = []) {
  const uniq = [...new Set(values)]
  return uniq.sort((a, b) => {
    const ia = order.indexOf(a), ib = order.indexOf(b)
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.localeCompare(b, 'ja')
  })
}

export default function App() {
  const { categories, products, error } = useCatalog()
  const [tab, setTab] = useHashTab(categories[0]?.id ?? 'beauty')
  const [filters, setFilters] = useState<Record<string, Filters>>({})
  const [query, setQuery] = useState('')
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [drawer, setDrawer] = useState(false)

  const [list, setList] = useLocalStorage<ListItem[]>('jp-shop:list', [])
  const [areaId, setAreaId] = useLocalStorage('jp-shop:area', 'shinjuku')
  const [customOrigin, setCustomOrigin] = useLocalStorage('jp-shop:origin', '')
  const [geo, setGeo] = useLocalStorage('jp-shop:geo', '')
  const { rate, isCustom, status, liveRate, setCustom } = useJpyTwdRate()

  const cat: Category | undefined = categories.find((c) => c.id === tab) ?? categories[0]
  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])
  const pageProducts = useMemo(() => products.filter((p) => p.categoryId === cat?.id), [products, cat])
  const f: Filters = (cat && filters[cat.id]) || {}
  const setFacet = (key: string, v: string) => {
    if (!cat) return
    setFilters((all) => ({ ...all, [cat.id]: { ...all[cat.id], [key]: v } }))
  }

  const matchFacet = (p: Product, facet: Facet, v?: string) => !v || facetValues(p, facet).includes(v)

  // 下拉選單（次要篩選）
  const selects: SelectFacet[] = (cat?.secondaryFacets ?? []).map((facet) => ({
    key: facet,
    allLabel: `全部${FACET_LABEL[facet]}`,
    options: orderedOptions(pageProducts.flatMap((p) => facetValues(p, facet))),
    value: f[facet] ?? '',
  }))
  const passSecondary = (p: Product) => (cat?.secondaryFacets ?? []).every((facet) => matchFacet(p, facet, f[facet]))

  // 按鈕列（主要分類）：數量依目前的次要篩選計算
  const chips = cat
    ? {
        allLabel: `全部${FACET_LABEL[cat.primaryFacet]}`,
        value: f.primary ?? '',
        options: orderedOptions(pageProducts.flatMap((p) => facetValues(p, cat.primaryFacet)), cat.primaryOptions).map((v) => ({
          value: v,
          count: pageProducts.filter((p) => passSecondary(p) && matchFacet(p, cat.primaryFacet, v)).length,
        })),
      }
    : null

  const searching = query.trim().length > 0
  const visible: Product[] = useMemo(() => {
    if (searching) {
      // 全站搜尋：依分頁順序排列
      const order = categories.map((c) => c.id)
      return products
        .filter((p) => fuzzyMatch(searchText(p), query))
        .sort((a, b) => order.indexOf(a.categoryId) - order.indexOf(b.categoryId))
    }
    return pageProducts.filter((p) => passSecondary(p) && (!cat || matchFacet(p, cat.primaryFacet, f.primary)))
  }, [searching, query, products, categories, pageProducts, f, cat]) // eslint-disable-line react-hooks/exhaustive-deps

  // 必買清單（跨分頁共用）
  const validList = list.filter((i) => byId.has(i.productId))
  const countByProduct = useMemo(() => {
    const m = new Map<string, number>()
    validList.forEach((i) => m.set(i.productId, (m.get(i.productId) ?? 0) + 1))
    return m
  }, [validList])
  const totalIn = validList.reduce((s, i) => {
    const p = byId.get(i.productId)!
    return s + priceOf(p, findShade(p, i.shadeKey)).taxIn
  }, 0)
  const isInList = (pid: string, key: string) => list.some((i) => i.productId === pid && i.shadeKey === key)
  const toggle = (pid: string, key: string) =>
    setList((l) =>
      l.some((i) => i.productId === pid && i.shadeKey === key)
        ? l.filter((i) => !(i.productId === pid && i.shadeKey === key))
        : [...l, { productId: pid, shadeKey: key, purchased: false, addedAt: Date.now() }],
    )
  const same = (a: ListItem) => (b: ListItem) => a.productId === b.productId && a.shadeKey === b.shadeKey

  const counts = Object.fromEntries(categories.map((c) => [c.id, products.filter((p) => p.categoryId === c.id).length]))
  const variantLabelOf = (p: Product) => catById.get(p.categoryId)?.variantLabel ?? '品項'

  const card = (p: Product) => (
    <ProductCard
      key={p.id}
      product={p}
      rate={rate}
      listCount={countByProduct.get(p.id) ?? 0}
      variantLabel={variantLabelOf(p)}
      onOpen={() => setOpenIndex(visible.indexOf(p))}
    />
  )

  return (
    <div className="mx-auto min-h-screen max-w-[430px] bg-white pb-28 shadow-sm">
      <header className="px-4 pb-2 pt-5">
        <p className="text-[11px] font-medium tracking-widest text-rose-brand">JAPAN SHOPPING GUIDE</p>
        <h1 className="mt-0.5 text-xl font-bold">日本購物圖鑑</h1>
        <p className="text-xs text-ink-3">{cat?.tagline ?? '挑商品、算台幣、排好購物路線'}</p>
      </header>

      <CategoryTabs
        categories={categories}
        active={cat?.id ?? ''}
        counts={counts}
        onChange={(id) => {
          setTab(id)
          setQuery('')
          window.scrollTo({ top: 0 })
        }}
      />

      <FilterBar
        chips={chips && chips.options.length ? chips : null}
        selects={selects.filter((s) => s.options.length > 1 || s.value)}
        onFacet={setFacet}
        query={query}
        onQuery={setQuery}
        countLabel={searching ? `全站找到 ${visible.length} 項` : `${visible.length} 個系列`}
        rate={rate}
        isCustomRate={isCustom}
        rateStatus={status}
        liveRate={liveRate}
        onRate={setCustom}
      />

      <main className="px-4 pt-4">
        {error && <p className="py-10 text-center text-sm text-rose-brand">{error}</p>}

        {!error && categories.length > 0 && visible.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-16 text-center text-sm text-ink-3">
            <PackageOpen className="h-8 w-8 text-[#e7c9d0]" />
            {searching ? '全站都找不到符合的商品，換個關鍵字試試？' : pageProducts.length === 0 ? '這個分頁還沒有商品' : '沒有符合篩選條件的商品'}
          </div>
        )}

        {searching ? (
          categories.map((c) => {
            const items = visible.filter((p) => p.categoryId === c.id)
            if (!items.length) return null
            const Icon = iconFor(c.icon)
            return (
              <section key={c.id} className="mb-6">
                <h2 className="mb-2 flex items-center gap-1.5 text-sm font-bold">
                  <Icon className="h-4 w-4 text-rose-brand" /> {c.name}
                  <span className="text-xs font-normal text-ink-3">{items.length} 項</span>
                </h2>
                <div className="grid grid-cols-2 gap-3">{items.map(card)}</div>
              </section>
            )
          })
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-4">{visible.map(card)}</div>
        )}
      </main>

      {validList.length > 0 && !drawer && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            onClick={() => setDrawer(true)}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-rose-brand px-4 py-3 text-sm font-bold text-white shadow-lg shadow-rose-brand/30 transition hover:bg-rose-hover active:scale-[0.99]"
          >
            <ShoppingBag className="h-4 w-4" />
            日本必買清單 ({validList.length}) · 共 {yen(totalIn)}
            <span className="font-medium opacity-90">(約 {twd(totalIn, rate)})</span>
          </button>
        </div>
      )}

      {openIndex !== null && visible[openIndex] && (
        <ProductModal
          products={visible}
          index={openIndex}
          onIndex={setOpenIndex}
          onClose={() => setOpenIndex(null)}
          rate={rate}
          areaPrefix={findArea(areaId).searchPrefix}
          variantLabelOf={variantLabelOf}
          isInList={isInList}
          onToggle={toggle}
        />
      )}

      {drawer && (
        <ShopDrawer
          items={validList}
          products={byId}
          categories={categories}
          rate={rate}
          areaId={areaId}
          onArea={setAreaId}
          customOrigin={customOrigin}
          onCustomOrigin={setCustomOrigin}
          geo={geo}
          onGeo={setGeo}
          onRemove={(it) => setList((l) => l.filter((x) => !same(it)(x)))}
          onTogglePurchased={(it) => setList((l) => l.map((x) => (same(it)(x) ? { ...x, purchased: !x.purchased } : x)))}
          onClose={() => setDrawer(false)}
        />
      )}
    </div>
  )
}
