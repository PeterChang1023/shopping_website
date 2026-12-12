// 共用爬蟲工具：抓 HTML、下載圖片（帶 UA/Referer 防盜連）、寫入 raw-scraped.json
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const RAW_FILE = path.join(ROOT, 'scripts', 'raw-scraped.json')

export const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

export async function fetchHtml(url, referer) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'ja,en;q=0.8', ...(referer ? { Referer: referer } : {}) },
  })
  if (!res.ok) throw new Error(`GET ${url} → HTTP ${res.status}`)
  return res.text()
}

/**
 * 下載圖片到 public/images/products/<productId>/<name>.<ext>
 * 回傳 JSON 中要記錄的「相對路徑」（不含開頭斜線，前端會自動加 BASE_URL）
 * opts.cache = true 時改存到 .cache/（原圖，不會被打包上線），回傳絕對路徑
 */
export async function downloadImage(url, productId, name, referer, opts = {}) {
  const ext = (path.extname(new URL(url).pathname) || '.jpg').toLowerCase()
  const rel = `images/products/${productId}/${name}${ext}`
  const abs = path.join(ROOT, opts.cache ? '.cache' : 'public', rel)
  await fs.mkdir(path.dirname(abs), { recursive: true })
  const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: referer } })
  if (!res.ok) throw new Error(`下載失敗 ${url} → HTTP ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  await fs.writeFile(abs, buf)
  console.log(`  ✓ ${opts.cache ? '.cache/' : ''}${rel} (${(buf.length / 1024).toFixed(0)} KB)`)
  return opts.cache ? abs : rel
}

/** 依 id 合併寫入 raw-scraped.json（同 id 覆蓋） */
export async function saveRaw(entry) {
  let all = []
  try {
    all = JSON.parse(await fs.readFile(RAW_FILE, 'utf8'))
  } catch {
    /* 第一次執行 */
  }
  all = all.filter((e) => e.id !== entry.id).concat(entry)
  await fs.writeFile(RAW_FILE, JSON.stringify(all, null, 2) + '\n')
  console.log(`\n已寫入 ${path.relative(ROOT, RAW_FILE)}（共 ${all.length} 筆）`)
}

export const clean = (s = '') => s.replace(/\r/g, '').replace(/[ \t　]+\n/g, '\n').trim()
export const taxFree = (taxIn) => Math.round(taxIn / 1.1)

/**
 * 把原圖（絕對路徑）壓縮成 WebP，存到 public/images/products/<productId>/<name>.webp，回傳相對路徑
 * - square: 置中裁成正方形（列表封面用）
 * - max: 最長邊像素
 */
export async function optimizeImage(srcAbs, productId, name, { square = false, max = 900, quality = 80 } = {}) {
  const sharp = (await import('sharp')).default
  const outRel = `images/products/${productId}/${name}.webp`
  const outAbs = path.join(ROOT, 'public', outRel)
  await fs.mkdir(path.dirname(outAbs), { recursive: true })
  let img = sharp(srcAbs).rotate()
  img = square
    ? img.resize(max, max, { fit: 'cover', position: 'centre' })
    : img.resize(max, max, { fit: 'inside', withoutEnlargement: true })
  const info = await img.webp({ quality }).toFile(outAbs)
  console.log(`  ⇢ ${outRel} (${info.width}×${info.height}, ${(info.size / 1024).toFixed(0)} KB)`)
  return outRel
}
