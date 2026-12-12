import { ShoppingBag } from 'lucide-react'
import type { Product } from '../types'
import { asset, priceRange, twd, yen } from '../lib/utils'
import Tags from './Tags'

interface Props {
  product: Product
  rate: number
  listCount: number
  variantLabel: string
  onOpen: () => void
}

export default function ProductCard({ product: p, rate, listCount, variantLabel, onOpen }: Props) {
  const { min, varies } = priceRange(p)
  const unit = variantLabel.includes('口味') ? '種選擇' : '款'
  return (
    <button onClick={onOpen} className="group flex flex-col text-left">
      <div className="relative isolate overflow-hidden rounded-xl bg-card">
        <img
          src={asset(p.seriesImage)}
          alt={p.name}
          loading="lazy"
          className={`aspect-square w-full transition group-hover:brightness-[0.98] group-active:scale-[0.98] ${
            p.seriesImageFit === 'cover' ? 'object-cover' : 'object-contain p-2 mix-blend-multiply'
          }`}
        />
        {listCount > 0 && (
          <span className="absolute right-1.5 top-1.5 flex items-center gap-0.5 rounded-full bg-rose-brand px-2 py-0.5 text-[11px] font-semibold text-white shadow">
            <ShoppingBag className="h-3 w-3" fill="currentColor" />
            {listCount}
          </span>
        )}
        {p.shades.length > 1 && (
          <span className="absolute bottom-1.5 left-1.5 rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] text-ink-2 shadow-sm">
            {p.shades.length} {unit}
          </span>
        )}
      </div>
      <h3 className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-ink-1">{p.name}</h3>
      <p className="mt-0.5 text-xs text-ink-3">
        {p.brand} · {p.type}
      </p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
        <span className="text-sm font-semibold text-ink-1">
          {yen(min)}
          {varies && <span className="text-xs font-normal text-ink-2"> 起</span>}
        </span>
        <span className="text-xs font-medium text-rose-brand">約 {twd(min, rate)}</span>
      </p>
      <div className="mt-1.5">
        <Tags tags={p.tags} sample={p.sample} size="xs" />
      </div>
    </button>
  )
}
