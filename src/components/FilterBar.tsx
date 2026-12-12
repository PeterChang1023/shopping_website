import { useEffect, useRef, useState } from 'react'
import { Pencil, RotateCcw, Search, X } from 'lucide-react'

export interface SelectFacet {
  key: string
  allLabel: string
  options: string[]
  value: string
}

interface Props {
  chips: { options: { value: string; count: number }[]; value: string; allLabel: string } | null
  selects: SelectFacet[]
  onFacet: (key: string, v: string) => void
  query: string
  onQuery: (v: string) => void
  countLabel: string
  rate: number
  isCustomRate: boolean
  rateStatus: 'loading' | 'live' | 'fallback'
  liveRate: number | null
  onRate: (v: number | null) => void
}

const selectCls =
  'select-chevron w-full rounded-xl border bg-white py-2 pl-3 pr-7 text-sm outline-none transition focus:border-rose-brand focus:ring-2 focus:ring-rose-soft'

export default function FilterBar(p: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(p.rate))
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) {
      setDraft(String(p.rate))
      setTimeout(() => inputRef.current?.select(), 0)
    }
  }, [editing]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    const v = Number(draft)
    if (v > 0 && v < 10) p.onRate(Number(v.toFixed(4)))
    setEditing(false)
  }
  const rateHint = p.isCustomRate ? '自訂匯率' : p.rateStatus === 'live' ? '即時匯率' : p.rateStatus === 'loading' ? '匯率載入中' : '預設匯率'
  const chip = (on: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-xs transition ${
      on ? 'border-rose-brand bg-rose-soft font-bold text-rose-brand' : 'border-gray-200 text-ink-2 hover:border-[#d9a5b1]'
    }`

  return (
    <div className="sticky top-0 z-20 space-y-2.5 border-b border-gray-100 bg-white/95 pb-3 pt-3 backdrop-blur">
      <label className="relative mx-4 block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
        <input
          type="search"
          value={p.query}
          onChange={(e) => p.onQuery(e.target.value)}
          placeholder="搜尋全站商品、品牌、色號、口味..."
          className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-9 text-sm outline-none transition placeholder:text-ink-3 focus:border-rose-brand focus:ring-2 focus:ring-rose-soft"
        />
        {p.query && (
          <button
            onClick={() => p.onQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-3 hover:text-ink-2"
            aria-label="清除搜尋"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </label>

      {!p.query && p.chips && (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4">
          <button className={chip(!p.chips.value)} onClick={() => p.onFacet('primary', '')}>
            {p.chips.allLabel}
          </button>
          {p.chips.options.map((o) => (
            <button
              key={o.value}
              className={chip(p.chips!.value === o.value)}
              onClick={() => p.onFacet('primary', p.chips!.value === o.value ? '' : o.value)}
            >
              {o.value}
              <span className="ml-1 opacity-60">{o.count}</span>
            </button>
          ))}
        </div>
      )}

      {!p.query && p.selects.length > 0 && (
        <div className={`grid gap-2 px-4 ${p.selects.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {p.selects.map((s) => (
            <select
              key={s.key}
              className={`${selectCls} ${s.value ? 'border-rose-brand text-rose-brand' : 'border-gray-200 text-ink-1'}`}
              value={s.value}
              onChange={(e) => p.onFacet(s.key, e.target.value)}
              aria-label={s.allLabel}
            >
              <option value="">{s.allLabel}</option>
              {s.options.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between px-4 text-xs">
        <span className="text-ink-2">{p.countLabel}</span>
        {editing ? (
          <div className="flex items-center gap-1.5">
            <span className="text-ink-3">¥1 =</span>
            <input
              ref={inputRef}
              inputMode="decimal"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && save()}
              className="w-20 rounded-lg border border-rose-brand px-2 py-1 text-right text-xs outline-none"
            />
            <span className="text-ink-3">NT$</span>
            <button onClick={save} className="rounded-lg bg-rose-brand px-2.5 py-1 font-medium text-white hover:bg-rose-hover">
              儲存
            </button>
            {p.isCustomRate && (
              <button
                onClick={() => {
                  p.onRate(null)
                  setEditing(false)
                }}
                className="rounded-lg p-1 text-ink-2 hover:text-rose-brand"
                title={`改回即時匯率${p.liveRate ? `（${p.liveRate}）` : ''}`}
                aria-label="改回即時匯率"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ) : (
          <button
            onClick={() => setEditing(true)}
            className="flex items-center gap-1 rounded-full bg-rose-soft px-3 py-1 font-medium text-rose-brand transition hover:bg-[#fae4e9]"
            title={rateHint}
          >
            匯率 {p.rate}
            <Pencil className="h-3 w-3" />
            <span className="sr-only">{rateHint}</span>
          </button>
        )}
      </div>
    </div>
  )
}
