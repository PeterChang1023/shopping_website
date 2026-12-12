// CANMAKE 官網商品頁爬蟲
// 用法：node scripts/scrape-canmake.mjs [商品網址] [商品id]
//   例：node scripts/scrape-canmake.mjs https://www.canmake.com/item/detail/nail-oil/ canmake-nail-oil
import * as cheerio from 'cheerio'
import { clean, downloadImage, fetchHtml, optimizeImage, saveRaw, taxFree } from './scraper-utils.mjs'

const REFERER = 'https://www.canmake.com/'
const url = process.argv[2] || 'https://www.canmake.com/item/detail/nail-oil/'
const slug = new URL(url).pathname.split('/').filter(Boolean).pop()
const id = process.argv[3] || `canmake-${slug}`

console.log(`抓取 ${url} → id: ${id}`)
const html = await fetchHtml(url, REFERER)
const $ = cheerio.load(html)

// 1. 基本資訊
const jpTitle = clean($('h1.p-item-basic__name').first().text())
const crumbs = $('.c-breadcrumbs__item').map((_, el) => clean($(el).text())).get()
const line = crumbs.length >= 3 ? crumbs[crumbs.length - 2] : '' // 例：Make me Happy
const priceText = $('.p-item-color__price-main-num').first().text() || $('[class*="price"]').text()
const priceJpyTaxIn = Number((priceText.match(/[¥￥]\s*([\d,]+)/) || [])[1]?.replace(/,/g, ''))
if (!priceJpyTaxIn) throw new Error('找不到價格')

// 商品說明：「商品詳細」(.p-item-info) 區塊，<br> 與段落轉換行
const info = $('.p-item-info').first().clone()
info.find('br').replaceWith('\n')
info.find('p, h3, h4, li').each((_, el) => { $(el).append('\n') })
const detailText = clean(info.text().split('お買い求めはこちら')[0])
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean)
  .join('\n')

// 2. 品項（色號／香味）：頁面內嵌的 colorGroups JSON
const m = html.match(/const\s+colorGroups\s*=\s*(\[.*?\]);\s*\n/s)
if (!m) throw new Error('找不到 colorGroups 資料')
const groups = JSON.parse(m[1])

// 系列共用圖（不屬於任何品項的主圖）
const commonImages = $('.common-image-slide img')
  .map((_, el) => $(el).attr('src'))
  .get()

console.log(`商品：${jpTitle}（${line}） ¥${priceJpyTaxIn}，${groups.length} 個品項`)

// 3. 圖片本地化：原圖存 .cache/（不上線），網站使用壓縮後的 WebP
const dl = async (u, name, opts = {}) =>
  optimizeImage(await downloadImage(u, id, name, REFERER, { cache: true }), id, name, opts)

// 系列主圖：第 1 個品項的商品照（官網共用圖多為特寫，另存為 detail-N）
const firstImg = groups[0]?.item_child_group?.[0]?.color_image_url || commonImages[0]
const seriesImage = firstImg ? await dl(firstImg, 'main', { max: 720 }) : null
const detailImages = []
for (const [j, u] of commonImages.entries()) detailImages.push(await dl(u, `detail-${j + 1}`))

const shades = []
for (const [i, g] of groups.entries()) {
  const n = i + 1
  const lines = clean(g.item_color_text).split('\n').map((s) => s.trim())
  const imgs = (g.item_child_group || []).map((c) => c.color_image_url).filter(Boolean)
  const image = imgs[0] ? await dl(imgs[0], `variant-${n}`) : null
  const extraImages = []
  for (const [j, u] of imgs.slice(1).entries()) extraImages.push(await dl(u, `variant-${n}-${j + 2}`))
  const swatchImage = g.item_color_thumbnail_url ? await dl(g.item_color_thumbnail_url, `swatch-${n}`, { max: 160 }) : null
  shades.push({
    code: g.item_color_sku || null,
    nameEn: g.item_color_name_en || g.item_color_name,
    jpName: lines[0] || g.item_color_name,
    jpCatch: lines[1] || '',
    jpNotes: lines.slice(2).join(' '),
    enText: clean(g.item_color_text_en),
    jpRemark: clean(g.item_color_note),
    isNew: !!g.item_color_new_fragrance_start || !!g.item_color_new_start,
    isLimited: !!g.item_color_limited_edition_start,
    image,
    extraImages,
    swatchImage,
  })
}

await saveRaw({
  id,
  brand: 'CANMAKE',
  line,
  jpName: line ? `${line} ${jpTitle}` : jpTitle,
  jpTitle,
  jpDescription: detailText,
  priceJpyTaxIn,
  priceJpyTaxFree: taxFree(priceJpyTaxIn),
  seriesImage,
  detailImages,
  sourceUrl: url,
  scrapedAt: new Date().toISOString(),
  shades,
})
