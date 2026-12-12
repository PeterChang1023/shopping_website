// Brulee Merize（ブリュレメリゼ）官網爬蟲：首頁即包含所有商品
// 用法：node scripts/scrape-bruleemerize.mjs
// 每個 <section> 為一個商品系列，「入數／價格」視為品項（口味／規格）
import * as cheerio from 'cheerio'
import { clean, downloadImage, fetchHtml, optimizeImage, saveRaw } from './scraper-utils.mjs'

const BASE = 'https://www.bruleemerize.jp/'
const REFERER = BASE
const abs = (u) => (u ? new URL(u.replace(/^\.\//, ''), BASE).href : null)
const num = (s) => Number(String(s).replace(/[^\d]/g, ''))

console.log(`抓取 ${BASE}`)
const html = await fetchHtml(BASE + 'index.html', REFERER)
const $ = cheerio.load(html)

// 首頁列出的門市（旗艦店）
const shopBlock = $('*:contains("東京ギフトパレット店")').last().closest('section, div')
const flagship = {
  jpName: 'ブリュレメリゼ JR東京駅 東京ギフトパレット店',
  address: '東京都千代田区丸の内1-9-1 JR東京駅 八重洲北口「東京ギフトパレット」内',
  note: clean(shopBlock.text()).includes('改札外') ? '改札外' : '',
}

const textOf = (el) => {
  const c = $(el).clone()
  c.find('br').replaceWith('\n')
  return clean(c.text())
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .join('\n')
}

const sections = $('section').filter((_, s) => $(s).find('ul.prices').length > 0).toArray()
console.log(`找到 ${sections.length} 個商品系列`)

for (const sec of sections) {
  const $s = $(sec)
  const slug = $s.attr('id') || $s.attr('class').split(' ')[0]
  const id = `bruleemerize-${slug}`
  // <h2> 可能拆成兩段（<span>副標</span>主名），＜菓子＞ 等標示放在帶 style 的 span
  const h2 = $s.find('.product-title h2').first().clone()
  const jpKind = clean(h2.find('span[style]').text())
  h2.find('span[style]').remove()
  const jpTitleParts = [clean(h2.find('span').text()), clean(h2.clone().children().remove().end().text())].filter(Boolean)
  const jpTitle = jpTitleParts.join('')
  const enTitle = $s.find('.product-title img').attr('alt') || ''

  const options = $s
    .find('ul.prices > li')
    .map((_, li) => ({
      qty: num($(li).find('.set strong').text()),
      unit: clean($(li).find('.set > span').text()),
      priceJpyTaxIn: num($(li).find('.price strong').text()),
    }))
    .get()
  const wrapNotes = textOf($s.find('.wrap-notes'))
  const catch_ = textOf($s.find('.product-title_m').first())
  const texts = $s.find('.inner > p.product-text').toArray().map(textOf)
  const refrigerated = $s.find('.icon-type').text().includes('冷蔵')
  const setContents = $s
    .find('ul.product-set li')
    .map((_, li) => `${clean($(li).children().first().text())} ×${num($(li).children().last().text())}`)
    .get()
  const storeFinder = $s.find('a.shop-btn').attr('href') || null

  console.log(`\n■ ${jpTitle}（${options.map((o) => `${o.qty}${o.unit} ¥${o.priceJpyTaxIn}`).join(' / ')}）`)

  // 圖片：情境照（pht_*.jpg）＋ 包裝照（img_*.png，可能有多張）
  const photo = abs($s.find('.product-photo img').attr('src'))
  const packs = $s
    .find('.product-item img, .product-left img')
    .map((_, img) => abs($(img).attr('src')))
    .get()
    .filter((u, i, a) => u && a.indexOf(u) === i)

  // 原圖下載到 .cache/（不會上線），再輸出壓縮後的 WebP 到 public/
  const photoRaw = photo ? await downloadImage(photo, id, 'photo', REFERER, { cache: true }) : null
  const packRaw = []
  for (const [i, u] of packs.entries()) packRaw.push(await downloadImage(u, id, `pack-${i + 1}`, REFERER, { cache: true }))

  // 列表封面：情境照置中裁正方形；沒有情境照就用第一張包裝照
  const seriesImage = await optimizeImage(photoRaw ?? packRaw[0], id, 'main', { square: !!photoRaw, max: 720 })
  const photoWide = photoRaw ? await optimizeImage(photoRaw, id, 'photo', { max: 1200 }) : null
  const packImages = []
  for (const [i, r] of packRaw.entries()) packImages.push({ src: packs[i], local: await optimizeImage(r, id, `pack-${i + 1}`) })

  await saveRaw({
    id,
    brand: 'Brulee Merize',
    jpTitle,
    jpTitleParts,
    jpKind,
    enTitle,
    jpCatch: catch_,
    jpTexts: texts,
    wrapNotes,
    refrigerated,
    setContents,
    options,
    seriesImage,
    photoWide,
    packImages,
    storeFinder,
    flagship,
    sourceUrl: `${BASE}#${slug}`,
    scrapedAt: new Date().toISOString(),
  })
}
