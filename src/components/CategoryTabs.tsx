import type { Category } from '../types'
import { iconFor } from '../lib/icons'

interface Props {
  categories: Category[]
  active: string
  counts: Record<string, number>
  onChange: (id: string) => void
}

export default function CategoryTabs({ categories, active, counts, onChange }: Props) {
  return (
    <nav className="no-scrollbar flex gap-1 overflow-x-auto border-b border-gray-100 px-4" role="tablist" aria-label="商品種類">
      {categories.map((c) => {
        const Icon = iconFor(c.icon)
        const on = c.id === active
        return (
          <button
            key={c.id}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(c.id)}
            className={`-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm transition ${
              on ? 'border-rose-brand font-bold text-rose-brand' : 'border-transparent text-ink-2 hover:text-ink-1'
            }`}
          >
            <Icon className="h-4 w-4" />
            {c.name}
            <span className={`text-[11px] ${on ? 'text-rose-brand/70' : 'text-ink-3'}`}>{counts[c.id] ?? 0}</span>
          </button>
        )
      })}
    </nav>
  )
}
