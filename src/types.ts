export interface Store {
  id: string
  name: string
  /** 給 Google Maps 搜尋用的日文／英文店名（品牌門市請寫完整店名，例如「ブリュレメリゼ 大丸東京店」） */
  mapQuery: string
  /** 門市所在地區（對應分頁的地區分類），連鎖藥妝等全國通路可省略 */
  region?: string
}

export interface Spec {
  label: string
  value: string
}

export interface Shade {
  code?: string
  /** 繁中品項名稱 */
  name: string
  /** 繁中簡稱（橫向捲軸小卡用），沒有則用 name */
  shortName?: string
  jpName: string
  /** 香氣／色澤／口味簡述 */
  note?: string
  image?: string
  swatchImage?: string
  swatchHex?: string
  /** 品項自己的價格（例如伴手禮不同入數），沒有則沿用商品價格 */
  priceJpyTaxIn?: number
  priceJpyTaxFree?: number
  /** 品項自己的規格（例如入數） */
  specs?: Spec[]
}

export interface Product {
  id: string
  brand: string
  name: string
  jpName: string
  /** 商品類型：唇彩、眼影、甜點… */
  type: string
  /** 可購買地區：東京、大阪、機場…（伴手禮用） */
  regions?: string[]
  /** 標籤：限定、新品、需冷藏、個別包裝… */
  tags?: string[]
  /** 規格：保存期限、內容量… */
  specs?: Spec[]
  description: string
  priceJpyTaxIn: number
  priceJpyTaxFree: number
  seriesImage: string
  /** 'cover'：封面為情境照，卡片滿版裁切顯示；預設 'contain'（去背商品照） */
  seriesImageFit?: 'cover' | 'contain'
  sourceUrl?: string
  /** 範例資料（非爬蟲取得） */
  sample?: boolean
  stores: Store[]
  shades: Shade[]
  /** 載入時自動補上：所屬分頁 id */
  categoryId: string
}

export type Facet = 'type' | 'region' | 'brand'

/** 一個分頁＝一種商品種類（public/data/categories.json） */
export interface Category {
  id: string
  name: string
  /** lucide 圖示名稱，見 src/lib/icons.ts */
  icon: string
  tagline: string
  dataFile: string
  /** 頁面上方按鈕列用哪個欄位分類 */
  primaryFacet: Facet
  /** 按鈕順序（沒列到的值會自動排在後面） */
  primaryOptions?: string[]
  /** 下拉選單篩選 */
  secondaryFacets: Facet[]
  /** 品項的叫法：「色號／香味」、「口味／規格」 */
  variantLabel: string
}

export interface ListItem {
  productId: string
  /** 品項識別：code 或 jpName */
  shadeKey: string
  purchased: boolean
  addedAt: number
}

export interface Area {
  id: string
  label: string
  /** 搜尋店鋪時加在前面的商圈關鍵字 */
  searchPrefix: string
  /** 預設路線起點 */
  origin: string
}
