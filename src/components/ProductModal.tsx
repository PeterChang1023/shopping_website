import { useEffect, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, ExternalLink, Plus, X } from 'lucide-react'
import type { Product, Spec } from '../types'
import { asset, priceOf, shadeKey, twd, yen } from '../lib/utils'
import Tags from './Tags'
import ShadeCarousel from './ShadeCarousel'
import StoreTags from './StoreTags'

interface Props {
  products: Product[]
  index: number
  onIndex: (i: number) => void
  onClose: () => void
  rate: number
  areaPrefix: string
  /** 依商品所屬分頁回傳品項叫法 */
  variantLabelOf: (p: Product) => string
  isInList: (productId: string, shadeKey: string) => boolean
  onToggle: (productId: string, shadeKey: string) => void
}

const arrowCls =
  'absolute top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink-1 shadow-md ring-1 ring-black/5 transition hover:text-rose-brand active:scale-95'

export default function ProductModal({ products, index, onIndex, onClose, rate, areaPrefix, variantLabelOf, isInList, onToggle }: Props) {
  const p = products[index]
  const [sel, setSel] = useState(0)
  const [centerToken, setCenterToken] = useState(0)

  // 切換商品 → 預設選中第 1 個品項
  useEffect(() => {
    setSel(0)
    setCenterToken(0)
  }, [p?.id])

  // 鎖定背景捲動
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const step = (d: number) => {
    if (!p) return
    const n = Math.min(p.shades.length - 1, Math.max(0, sel + d))
    if (n === sel) return
    setSel(n)
    setCenterToken((t) => t + 1)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!p) return null
  const shade = p.shades[sel] ?? p.shades[0]
  const key = shade ? shadeKey(shade) : ''
  const inList = shade ? isInList(p.id, key) : false
  const mainImg = asset(shade?.image || p.seriesImage)
  const price = priceOf(p, shade)
  const specs: Spec[] = [...(p.specs ?? []), ...(shade?.specs ?? [])]
  const variantLabel = variantLabelOf(p)

  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-black/40 animate-fade-in" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-[430px] flex-col bg-white animate-sheet-up sm:my-4 sm:h-[calc(100%-2rem)] sm:rounded-2xl sm:overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={p.name}
      >
        {/* 頂部列 */}
        <header className="flex items-start gap-3 border-b border-gray-100 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold leading-snug text-ink-1">{p.name}</h2>
            <p className="mt-0.5 truncate text-xs text-ink-3">
              {p.jpName} · {p.brand}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex shrink-0 items-center gap-0.5 rounded-full px-2.5 py-1.5 text-sm text-ink-2 hover:bg-gray-100"
          >
            <X className="h-4 w-4" /> 關閉
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain">
          {/* 中央大圖 */}
          <div className="relative isolate mx-4 mt-3 overflow-hidden rounded-2xl bg-card">
            <img
              key={mainImg}
              src={mainImg}
              alt={shade?.name}
              className="aspect-square w-full object-contain p-4 mix-blend-multiply animate-fade-in"
            />
            {sel > 0 && (
              <button className={`${arrowCls} left-2`} onClick={() => step(-1)} aria-label="上一個品項">
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            {sel < p.shades.length - 1 && (
              <button className={`${arrowCls} right-2`} onClick={() => step(1)} aria-label="下一個品項">
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
            <span className="absolute bottom-2 right-3 rounded-full bg-white/90 px-2 py-0.5 text-[11px] text-ink-2 shadow-sm">
              {sel + 1} / {p.shades.length}
            </span>
          </div>

          {/* 品項資訊與價格 */}
          {shade && (
            <section className="px-4 pt-3 text-center">
              <p className="text-xs text-ink-3">
                {shade.code && <span className="mr-1">{shade.code}</span>}
                {shade.jpName}
              </p>
              <h3 className="mt-0.5 text-lg font-bold text-rose-brand">{shade.name}</h3>
              {shade.note && <p className="mt-0.5 text-sm text-ink-2">{shade.note}</p>}
              <p className="mt-2 text-sm">
                <span className="font-semibold text-ink-1">{yen(price.taxIn)}</span>
                <span className="text-ink-3"> (含稅) / 未稅 {yen(price.taxFree)} · </span>
                <b className="text-rose-brand">約 {twd(price.taxIn, rate)}</b>
              </p>
            </section>
          )}

          {/* 橫向捲軸品項選擇器 */}
          <p className="mt-3 px-4 text-xs text-ink-3">
            選擇{variantLabel}（{p.shades.length}）
          </p>
          <div>
            <ShadeCarousel
              shades={p.shades}
              selected={sel}
              onSelect={setSel}
              resetKey={p.id}
              centerToken={centerToken}
            />
          </div>

          <section className="space-y-3 px-4 pb-4 pt-2">
            <button
              onClick={() => onToggle(p.id, key)}
              className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-bold transition active:scale-[0.99] ${
                inList
                  ? 'border border-rose-brand bg-rose-soft text-rose-brand'
                  : 'bg-rose-brand text-white hover:bg-rose-hover'
              }`}
            >
              {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {inList ? '已加入必買清單（點擊移除）' : '加入日本必買清單'}
            </button>

            {p.stores.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-medium text-ink-2">日本哪裡買</p>
                <StoreTags stores={p.stores} prefix={areaPrefix} />
              </div>
            )}

            <Tags tags={p.tags} sample={p.sample} />
            {p.regions && p.regions.length > 0 && (
              <p className="text-xs text-ink-2">
                <span className="text-ink-3">可購買地區：</span>
                {p.regions.join('、')}
              </p>
            )}
            {specs.length > 0 && (
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl bg-card px-3 py-2 text-xs">
                {specs.map((sp) => (
                  <div key={sp.label + sp.value} className="contents">
                    <dt className="text-ink-3">{sp.label}</dt>
                    <dd className="text-ink-1">{sp.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink-2">{p.description}</p>
            {p.sourceUrl && (
              <a
                href={p.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-ink-3 hover:text-rose-brand"
              >
                官網資料來源 <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </section>
        </div>

        {/* 跨系列切換 */}
        <footer className="flex items-center justify-between border-t border-gray-100 bg-white px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
          <button
            disabled={index === 0}
            onClick={() => onIndex(index - 1)}
            className="flex items-center gap-0.5 rounded-lg px-2 py-1.5 text-sm font-medium text-ink-1 hover:text-rose-brand disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" /> 上一款
          </button>
          <span className="text-xs text-ink-3">
            {index + 1} / {products.length}
          </span>
          <button
            disabled={index === products.length - 1}
            onClick={() => onIndex(index + 1)}
            className="flex items-center gap-0.5 rounded-lg px-2 py-1.5 text-sm font-medium text-ink-1 hover:text-rose-brand disabled:opacity-30"
          >
            下一款 <ChevronRight className="h-4 w-4" />
          </button>
        </footer>
      </div>
    </div>
  )
}
