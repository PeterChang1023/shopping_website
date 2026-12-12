import { useEffect, useRef } from 'react'
import type { Shade } from '../types'
import { asset, yen } from '../lib/utils'

interface Props {
  shades: Shade[]
  selected: number
  onSelect: (i: number) => void
  /** 換商品時改變，用來把捲軸歸零 */
  resetKey: string
  /** 只有由箭頭／鍵盤切換時才自動置中 */
  centerToken: number
}

export default function ShadeCarousel({ shades, selected, onSelect, resetKey, centerToken }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const items = useRef<(HTMLButtonElement | null)[]>([])
  const drag = useRef({ active: false, startX: 0, startLeft: 0, moved: false })

  // 換商品：捲軸歸零至最左側
  useEffect(() => {
    scroller.current?.scrollTo({ left: 0, behavior: 'auto' })
  }, [resetKey])

  // 箭頭切換：讓選中的小卡平滑捲動到捲軸中央
  useEffect(() => {
    if (centerToken === 0) return
    items.current[selected]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [centerToken]) // eslint-disable-line react-hooks/exhaustive-deps

  // 電腦：滑鼠拖曳捲動
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !scroller.current) return
    drag.current = { active: true, startX: e.clientX, startLeft: scroller.current.scrollLeft, moved: false }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const el = scroller.current
    if (!drag.current.active || !el) return
    const dx = e.clientX - drag.current.startX
    if (!drag.current.moved && Math.abs(dx) > 5) {
      drag.current.moved = true
      el.style.scrollSnapType = 'none'
      el.style.scrollBehavior = 'auto'
      el.setPointerCapture(e.pointerId)
    }
    if (drag.current.moved) el.scrollLeft = drag.current.startLeft - dx
  }
  const endDrag = () => {
    const el = scroller.current
    if (!drag.current.active || !el) return
    drag.current.active = false
    el.style.scrollSnapType = ''
    el.style.scrollBehavior = ''
  }
  // 電腦：滑鼠滾輪直向轉橫向
  const onWheel = (e: React.WheelEvent) => {
    const el = scroller.current
    if (!el || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    if (el.scrollWidth > el.clientWidth) el.scrollLeft += e.deltaY
  }

  return (
    <div className="relative">
      <div
        ref={scroller}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onWheel={onWheel}
        className="thin-scrollbar flex cursor-grab select-none flex-nowrap gap-2.5 overflow-x-auto scroll-smooth px-4 py-2 snap-x snap-mandatory active:cursor-grabbing"
        role="listbox"
        aria-label="選擇品項／色號"
      >
        {shades.map((s, i) => {
          const active = i === selected
          const thumb = s.swatchImage || s.image
          return (
            <button
              key={(s.code || '') + s.jpName}
              ref={(el) => (items.current[i] = el)}
              role="option"
              aria-selected={active}
              onClick={(e) => {
                if (drag.current.moved) {
                  e.preventDefault()
                  drag.current.moved = false
                  return
                }
                onSelect(i)
              }}
              className={`flex w-24 shrink-0 snap-center flex-col items-center rounded-xl border p-2 text-center transition-all ${
                active
                  ? 'scale-[1.04] border-rose-brand bg-rose-soft shadow-md'
                  : 'border-gray-200 bg-white hover:border-[#d9a5b1]'
              }`}
            >
              <span
                className={`h-12 w-12 overflow-hidden rounded-full border ${active ? 'border-rose-brand' : 'border-gray-200'}`}
                style={{ backgroundColor: s.swatchHex || '#F3F4F6' }}
              >
                {thumb && <img src={asset(thumb)} alt="" draggable={false} className="h-full w-full object-cover" />}
              </span>
              {s.code && (
                <span className={`mt-1.5 text-[10px] leading-none ${active ? 'text-rose-brand' : 'text-ink-3'}`}>{s.code}</span>
              )}
              <span
                className={`mt-1 line-clamp-2 text-xs leading-tight ${active ? 'font-bold text-rose-brand' : 'text-ink-1'}`}
              >
                {s.shortName || s.name}
              </span>
              {s.priceJpyTaxIn !== undefined && (
                <span className={`mt-0.5 text-[10px] ${active ? 'text-rose-brand' : 'text-ink-3'}`}>{yen(s.priceJpyTaxIn)}</span>
              )}
            </button>
          )
        })}
      </div>
      {/* 左右漸層：提示可滑動 */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-white" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-white" />
    </div>
  )
}
