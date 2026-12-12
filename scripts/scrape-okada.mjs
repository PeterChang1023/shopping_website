// 岡田謹製（あんバタ屋 anbataya.jp ／ 茶織屋 chaoriya.jp）爬蟲：兩站皆為單頁式
// 用法：node scripts/scrape-okada.mjs [anbataya|chaoriya]（省略則兩個都抓）
// 商品名稱是圖片，取自 <img alt>；HTML 註解掉的商品（已下架）不會被抓到
import * as cheerio from 'cheerio'
import { clean, downloadImage, fetchHtml, optimizeImage, saveRaw } from './scraper-utils.mjs'

const num = (s) => Number(String(s).replace(/[^\d]/g, ''))
const lines = ($, el) => {
  const c = $(el).clone()
  c.find('br').replaceWith('\n')
  return clean(c.text()).split('\n').map((s) => s.trim()).filter(Boolean)
}
const bgUrl = (style = '') => (style.match(/url\((['"]?)([^'")]+)\1\)/) || [])[2]

async function images(id, base, photoUrl, packUrls) {
  const abs = (u) => new URL(u, base).href
  const dl = (u, name) => downloadImage(abs(u), id, name, base, { cache: true })
  const photoRaw = photoUrl ? await dl(photoUrl, 'photo') : null
  const packRaw = []
  for (const [i, u] of packUrls.entries()) packRaw.push(await dl(u, `pack-${i + 1}`))
  const seriesImage = await optimizeImage(photoRaw ?? packRaw[0], id, 'main', { square: !!photoRaw, max: 720 })
  const photo = photoRaw ? await optimizeImage(photoRaw, id, 'photo', { max: 1200 }) : null
  const packs = []
  for (const [i, r] of packRaw.entries()) packs.push(await optimizeImage(r, id, `pack-${i + 1}`))
  return { seriesImage, photo, packs, hasPhoto: !!photoRaw }
}

async function anbataya() {
  const BASE = 'https://anbataya.jp/'
  const $ = cheerio.load(await fetchHtml(BASE, BASE))
  const boxes = $('.productsBox').toArray()
  console.log(`あんバタ屋：${boxes.length} 個商品`)
  const seen = new Set()
  for (const box of boxes) {
    const $b = $(box)
    // 標題圖 alt 偶有誤植（例如填成網址），此時改用包裝圖 alt 去掉「N個入箱／箱」
    let jpName = clean($b.find('dt img').first().attr('alt'))
    if (!jpName || /^https?:/.test(jpName))
      jpName = clean($b.find('.item_case img').first().attr('alt')).replace(/\d+個入箱$|箱$/, '').trim()
    if (!jpName || seen.has(jpName)) continue
    seen.add(jpName)
    const slug = ($b.find('dt img').attr('src') || '').match(/title_item_([a-z_0-9]+?)(?:_new)?\.png/)?.[1] || String(seen.size)
    const id = `anbataya-${slug.replace(/_/g, '-')}`
    const other = $b.find('.other').first().clone()
    const accordion = other.find('.item_accordion').remove()
    const notes = lines($, other)
    const priceTexts = accordion.find('p.price').toArray().map((p) => clean($(p).text()))
    const qtyNote = notes.find((n) => n.startsWith('個数：'))?.replace('個数：', '')
    const options = priceTexts.map((t) => {
      // 「6個入 2,074円」或只有「2,160円」
      const withQty = t.match(/(\d+)\s*(個入|枚入|個)\s*([\d,]+)\s*円/)
      if (withQty) return { qty: `${withQty[1]}${withQty[2]}`, priceJpyTaxIn: num(withQty[3]) }
      return { qty: qtyNote || '', priceJpyTaxIn: num(t.match(/([\d,]+)\s*円/)?.[1] || t) }
    })
    const text = lines($, $b.find('dd.text p').first())
    const photo = bgUrl($b.find('.products_image').attr('style'))
    const packs = $b.find('.item_case img').toArray().map((i) => $(i).attr('src'))
    console.log(`■ ${jpName}  ${options.map((o) => `${o.qty} ¥${o.priceJpyTaxIn}`).join(' / ')}  [${notes.filter((n) => !n.startsWith('個数')).join('｜')}]`)
    const img = await images(id, BASE, photo, packs)
    await saveRaw({ id, brand: '岡田謹製あんバタ屋', jpName, jpCatch: text[0] || '', jpText: text.slice(1).join('\n'), notes, options, ...img, sourceUrl: `${BASE}#products`, scrapedAt: new Date().toISOString() })
  }
}

async function chaoriya() {
  const BASE = 'https://chaoriya.jp/'
  const $ = cheerio.load(await fetchHtml(BASE, BASE))
  const items = $('article.p-home-products__item').toArray()
  console.log(`茶織屋：${items.length} 個商品`)
  for (const it of items) {
    const $a = $(it)
    const jpName = clean($a.find('.p-home-products__title img').attr('alt'))
    const slug = ($a.find('.p-home-products__title img').attr('src') || '').match(/logo-([a-z-]+?)(?:_\d+)?\.(svg|png)/)?.[1]
    const id = `chaoriya-${slug}`
    const options = $a.find('.p-home-products__price-item').toArray().map((p) => {
      const t = clean($(p).text())
      const m = t.match(/^(.*?)\s*([\d,]+)\s*円/)
      return { qty: clean(m?.[1] || ''), priceJpyTaxIn: num(m?.[2] || t) }
    })
    const info = $a.find('.p-home-products__info').first().clone()
    info.find('.p-home-products__link, .p-home-products__price').remove()
    const notes = lines($, info)
    const desc = lines($, $a.find('.p-home-products__desc-jp'))
    const photo = $a.find('.p-home-products__image img').attr('src')
    const packs = $a.find('.p-home-products__package-img img').toArray().map((i) => $(i).attr('src'))
    console.log(`■ ${jpName}  ${options.map((o) => `${o.qty} ¥${o.priceJpyTaxIn}`).join(' / ')}  [${notes.join('｜')}]`)
    const img = await images(id, BASE, photo, packs)
    await saveRaw({ id, brand: '岡田謹製茶織屋', jpName, jpCatch: clean($a.find('.p-home-products__catch-copy').text()), jpText: desc.join('\n'), notes, options, ...img, sourceUrl: `${BASE}#products`, scrapedAt: new Date().toISOString() })
  }
}

const which = process.argv[2]
if (!which || which === 'anbataya') await anbataya()
if (!which || which === 'chaoriya') await chaoriya()
