import { useMemo, useState } from 'react'
import { Check, Crosshair, MapPin, Navigation, Trash2, X } from 'lucide-react'
import type { Category, ListItem, Product } from '../types'
import { AREAS, GEO_AREA_ID } from '../lib/areas'
import { asset, findShade, mapsDirUrl, mapsSearchUrl, priceOf, twd, yen } from '../lib/utils'
import { iconFor } from '../lib/icons'
import { planStops } from '../lib/route'
import StoreTags from './StoreTags'

const TAX_FREE_MIN = 5000

interface Props {
  items: ListItem[]
  products: Map<string, Product>
  categories: Category[]
  rate: number
  areaId: string
  onArea: (id: string) => void
  customOrigin: string
  onCustomOrigin: (v: string) => void
  geo: string
  onGeo: (v: string) => void
  onRemove: (it: ListItem) => void
  onTogglePurchased: (it: ListItem) => void
  onClose: () => void
}

export default function ShopDrawer(p: Props) {
  const [geoMsg, setGeoMsg] = useState('')
  const area = AREAS.find((a) => a.id === p.areaId) ?? AREAS[2]
  const prefix = area.searchPrefix

  const rows = p.items
    .map((it) => {
      const prod = p.products.get(it.productId)
      return prod ? { it, prod, shade: findShade(prod, it.shadeKey) } : null
    })
    .filter((r): r is NonNullable<typeof r> => !!r)

  const totalIn = rows.reduce((s, r) => s + priceOf(r.prod, r.shade).taxIn, 0)
  const totalFree = rows.reduce((s, r) => s + priceOf(r.prod, r.shade).taxFree, 0)
  const groups = p.categories
    .map((c) => ({ cat: c, rows: rows.filter((r) => r.prod.categoryId === c.id) }))
    .filter((g) => g.rows.length)
  const gap = Math.max(0, TAX_FREE_MIN - totalFree)
  const done = rows.filter((r) => r.it.purchased).length

  const todo = p.items.filter((i) => !i.purchased)
  const { stops, orphans } = useMemo(() => planStops(todo, p.products), [todo, p.products])

  const origin = p.customOrigin.trim() || (area.id === GEO_AREA_ID ? p.geo : area.origin)
  const stopQuery = (q: string) => `${prefix} ${q}`.trim()
  const routeUrl = stops.length ? mapsDirUrl(origin, stops.map((s) => stopQuery(s.store.mapQuery))) : ''

  const locate = () => {
    p.onArea(GEO_AREA_ID)
    if (!navigator.geolocation) return setGeoMsg('此瀏覽器不支援定位')
    setGeoMsg('定位中…')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        p.onGeo(`${pos.coords.latitude.toFixed(5)},${pos.coords.longitude.toFixed(5)}`)
        setGeoMsg('已取得目前位置')
      },
      () => setGeoMsg('無法取得定位，請允許定位權限或改用自訂起點'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-black/40 animate-fade-in" onClick={p.onClose}>
      <div className="mt-auto flex max-h-[92vh] w-full max-w-[430px] flex-col rounded-t-3xl bg-white animate-sheet-up" onClick={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-4 pb-2 pt-3">
          <div>
            <h2 className="text-base font-bold">🛍️ 日本必買清單</h2>
            <p className="text-xs text-ink-3">
              共 {rows.length} 項 · 已購買 {done} 項
            </p>
          </div>
          <button onClick={p.onClose} className="rounded-full p-2 text-ink-2 hover:bg-gray-100" aria-label="關閉">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pb-6">
          {/* 清單明細（依分頁分組） */}
          {groups.map((g) => {
            const Icon = iconFor(g.cat.icon)
            return (
              <section key={g.cat.id}>
                <h3 className="flex items-center gap-1.5 border-b border-gray-100 pb-1.5 text-xs font-bold text-ink-2">
                  <Icon className="h-3.5 w-3.5 text-rose-brand" /> {g.cat.name}
                  <span className="font-normal text-ink-3">{g.rows.length} 項</span>
                </h3>
                <ul className="divide-y divide-gray-100">
                {g.rows.map(({ it, prod, shade }) => (
                  <li key={it.productId + it.shadeKey} className={`flex gap-3 py-3 ${it.purchased ? 'opacity-50' : ''}`}>
                    <button
                      onClick={() => p.onTogglePurchased(it)}
                      className={`mt-6 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                        it.purchased ? 'border-rose-brand bg-rose-brand text-white' : 'border-gray-300'
                      }`}
                      aria-label={it.purchased ? '標記為未購買' : '標記為已購買'}
                    >
                      {it.purchased && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <span className="isolate h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-card">
                      <img
                        src={asset(shade?.image || shade?.swatchImage || prod.seriesImage)}
                        alt=""
                        className="h-full w-full object-contain p-1 mix-blend-multiply"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-bold leading-snug ${it.purchased ? 'line-through' : ''}`}>{prod.name}</p>
                      <p className="truncate text-[11px] text-ink-3">{prod.jpName}</p>
                      {shade && (
                        <p className="mt-0.5 text-xs text-rose-brand">
                          {shade.code && `${shade.code} `}
                          {shade.name}
                          <span className="text-ink-3">（{shade.jpName}）</span>
                        </p>
                      )}
                      <p className="mt-0.5 text-xs">
                        <b>{yen(priceOf(prod, shade).taxIn)}</b> <span className="text-ink-2">約 {twd(priceOf(prod, shade).taxIn, p.rate)}</span>
                      </p>
                      <div className="mt-1.5">
                        <StoreTags stores={prod.stores} prefix={prefix} small />
                      </div>
                    </div>
                    <button
                      onClick={() => p.onRemove(it)}
                      className="self-start rounded-full p-1.5 text-ink-3 hover:bg-rose-soft hover:text-rose-brand"
                      aria-label="從清單移除"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
                </ul>
              </section>
            )
          })}

          {/* 金額與退稅 */}
          <section className="rounded-2xl bg-rose-soft p-4 text-sm">
            <div className="flex justify-between"><span className="text-ink-2">含稅日幣總額</span><b>{yen(totalIn)}</b></div>
            <div className="mt-1 flex justify-between"><span className="text-ink-2">未稅日幣總額</span><b>{yen(totalFree)}</b></div>
            <div className="mt-1 flex justify-between"><span className="text-ink-2">折合台幣（含稅）</span><b className="text-rose-brand">約 {twd(totalIn, p.rate)}</b></div>
            <p className="mt-3 rounded-xl bg-white px-3 py-2 text-xs leading-relaxed">
              {gap > 0 ? (
                <>距離免稅門檻（同一店家未稅滿 {yen(TAX_FREE_MIN)}）還差 <b className="text-rose-brand">{yen(gap)}</b></>
              ) : (
                <>✨ 未稅總額已達 {yen(TAX_FREE_MIN)} 免稅門檻</>
              )}
              <span className="mt-1 block text-[10px] text-ink-3">
                ※ 門檻以「同一天、同一店家」合計計算，實際退稅方式與條件以店家及日本現行規定為準。
              </span>
            </p>
          </section>

          {/* 起點設定 */}
          <section>
            <h3 className="mb-2 text-sm font-bold">逛街商圈與起點</h3>
            <div className="flex flex-wrap gap-1.5">
              {AREAS.map((a) => {
                const active = a.id === p.areaId
                const isGeo = a.id === GEO_AREA_ID
                return (
                  <button
                    key={a.id}
                    onClick={() => (isGeo ? locate() : p.onArea(a.id))}
                    className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs transition ${
                      active ? 'border-rose-brand bg-rose-soft font-bold text-rose-brand' : 'border-gray-200 text-ink-2 hover:border-[#d9a5b1]'
                    }`}
                  >
                    {isGeo && <Crosshair className="h-3 w-3" />}
                    {a.label}
                  </button>
                )
              })}
            </div>
            {geoMsg && p.areaId === GEO_AREA_ID && <p className="mt-1.5 text-xs text-ink-3">{geoMsg}</p>}
            <label className="mt-3 block">
              <span className="text-xs text-ink-2">自訂起點（飯店或車站，優先使用）</span>
              <input
                value={p.customOrigin}
                onChange={(e) => p.onCustomOrigin(e.target.value)}
                placeholder="例如：新宿王子大飯店"
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-rose-brand focus:ring-2 focus:ring-rose-soft"
              />
            </label>
            <p className="mt-1.5 text-xs text-ink-3">
              目前起點：<span className="text-ink-1">{origin || '（由 Google Maps 使用你的目前位置）'}</span>
            </p>
          </section>

          {/* 最少站數採購建議 */}
          <section>
            <h3 className="mb-2 text-sm font-bold">最少站數採購建議</h3>
            {todo.length === 0 ? (
              <p className="text-xs text-ink-3">清單內商品都已購買完畢 🎉</p>
            ) : (
              <ol className="space-y-2">
                {stops.map((s, i) => (
                  <li key={s.store.id} className="flex items-start gap-3 rounded-xl border border-gray-100 p-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-brand text-xs font-bold text-white">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{s.store.name}</p>
                      <p className="mt-0.5 text-xs text-ink-2">
                        可買齊 {s.items.length} 項：
                        {s.items
                          .map((it) => {
                            const prod = p.products.get(it.productId)!
                            const sh = findShade(prod, it.shadeKey)
                            return `${prod.name}${sh ? `（${sh.shortName || sh.name}）` : ''}`
                          })
                          .join('、')}
                      </p>
                    </div>
                    <a
                      href={mapsSearchUrl(stopQuery(s.store.mapQuery))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex shrink-0 items-center gap-0.5 rounded-full bg-rose-soft px-2.5 py-1 text-xs font-medium text-rose-brand"
                    >
                      <MapPin className="h-3 w-3" /> 地圖
                    </a>
                  </li>
                ))}
                {orphans.length > 0 && <li className="text-xs text-ink-3">另有 {orphans.length} 項未標註販售通路</li>}
              </ol>
            )}
          </section>
        </div>

        {routeUrl && (
          <div className="border-t border-gray-100 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
            <a
              href={routeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-brand py-3 text-sm font-bold text-white hover:bg-rose-hover"
            >
              <Navigation className="h-4 w-4" />
              一鍵多站步行導航（{stops.length} 站）
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
