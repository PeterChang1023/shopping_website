// 產生範例商品（非爬蟲）的 SVG 示意圖：node scripts/gen-sample-images.mjs
import fs from 'node:fs/promises'
import path from 'node:path'
import { ROOT } from './scraper-utils.mjs'

const out = async (id, name, svg) => {
  const dir = path.join(ROOT, 'public/images/products', id)
  await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(path.join(dir, name), svg.trim() + '\n')
}
const wrap = (body, defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs>${defs}</defs>${body}</svg>`
const shadow = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="10" fill="#000" opacity=".06"/>`

// ── 唇釉：透明管身＋色液＋蓋子
const lipTube = (x, color, label, s = 1) => `
<g transform="translate(${x} 0) scale(${s})" >
  ${shadow(0, 352, 34)}
  <rect x="-26" y="40" width="52" height="118" rx="10" fill="#2B2B2E"/>
  <rect x="-20" y="48" width="6" height="100" rx="3" fill="#fff" opacity=".18"/>
  <rect x="-30" y="156" width="60" height="192" rx="14" fill="${color}"/>
  <rect x="-30" y="156" width="60" height="192" rx="14" fill="url(#gloss)"/>
  <rect x="-22" y="166" width="8" height="170" rx="4" fill="#fff" opacity=".35"/>
  <text x="0" y="262" text-anchor="middle" font-family="Helvetica,Arial" font-size="11" fill="#fff" opacity=".9" letter-spacing="1.5" transform="rotate(-90 0 262)">${label}</text>
</g>`
const gloss = `<linearGradient id="gloss" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".15"/></linearGradient>`

// ── 眼影盤：四色方格
const palette = (cols, s = 1, x = 200, y = 200) => `
<g transform="translate(${x} ${y}) scale(${s})">
  ${shadow(0, 128, 130)}
  <rect x="-130" y="-120" width="260" height="240" rx="22" fill="#1F1F22"/>
  <rect x="-118" y="-108" width="236" height="216" rx="14" fill="#2C2C30"/>
  ${cols
    .map((c, i) => {
      const cx = i % 2 ? 54 : -54
      const cy = i < 2 ? -48 : 48
      return `<rect x="${cx - 48}" y="${cy - 42}" width="96" height="84" rx="10" fill="${c}"/>
      <rect x="${cx - 48}" y="${cy - 42}" width="96" height="84" rx="10" fill="url(#shimmer)" opacity="${i === 3 ? 0.9 : 0.35}"/>`
    })
    .join('')}
</g>`
const shimmer = `<radialGradient id="shimmer" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>`

// ── 腮紅：圓形粉餅盒
const blush = (color, s = 1, x = 200, y = 205) => `
<g transform="translate(${x} ${y}) scale(${s})">
  ${shadow(0, 128, 120)}
  <circle r="128" fill="#EDE6E3"/>
  <circle r="118" fill="#F7F2F0"/>
  <circle r="98" fill="${color}"/>
  <circle r="98" fill="url(#soft)"/>
  <path d="M-60 -20 q60 -40 120 0" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none"/>
  <path d="M-60 10 q60 -40 120 0" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none"/>
  <path d="M-60 40 q60 -40 120 0" stroke="#fff" stroke-opacity=".2" stroke-width="3" fill="none"/>
</g>`
const soft = `<radialGradient id="soft" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity=".08"/></radialGradient>`

const swatch = (cols) => {
  if (cols.length === 1) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${cols[0]}"/><rect width="100" height="100" fill="url(#g)"/><defs><radialGradient id="g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs></svg>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${cols
    .map((c, i) => `<rect x="${i % 2 ? 50 : 0}" y="${i < 2 ? 0 : 50}" width="50" height="50" fill="${c}"/>`)
    .join('')}</svg>`
}

export const SAMPLES = {
  'cezanne-watery-tint-lip': ['#E8837A', '#C2556B', '#EE9A6B', '#A3304A', '#D4A08A'],
  'kate-layer-eyes': [
    ['#E9D3BF', '#C49A78', '#8E6247', '#B8865A'],
    ['#EFD2D2', '#C98C93', '#9E475B', '#D8A7A5'],
    ['#F7DCD6', '#F0B7A8', '#D98C86', '#F3C9B9'],
    ['#F3E6CF', '#DCC08F', '#A98A5B', '#E9D3A3'],
  ],
  'excel-soft-blush': ['#E3B29A', '#EE9F9C', '#BD7A7C', '#EF9A78'],
}

const lips = SAMPLES['cezanne-watery-tint-lip']
await out('cezanne-watery-tint-lip', 'main.svg', wrap(lips.map((c, i) => lipTube(80 + i * 60, c, '', 0.9)).join(''), gloss))
for (const [i, c] of lips.entries()) {
  await out('cezanne-watery-tint-lip', `variant-${i + 1}.svg`, wrap(`<g transform="translate(0 -6)">${lipTube(200, c, `WATERY TINT 0${i + 1}`, 1.05)}</g>`, gloss))
  await out('cezanne-watery-tint-lip', `swatch-${i + 1}.svg`, swatch([c]))
}

const eyes = SAMPLES['kate-layer-eyes']
await out('kate-layer-eyes', 'main.svg', wrap(eyes.map((cs, i) => palette(cs, 0.62, i % 2 ? 282 : 118, i < 2 ? 118 : 282)).join(''), shimmer))
for (const [i, cs] of eyes.entries()) {
  await out('kate-layer-eyes', `variant-${i + 1}.svg`, wrap(palette(cs, 1.1), shimmer))
  await out('kate-layer-eyes', `swatch-${i + 1}.svg`, swatch(cs))
}

const blushes = SAMPLES['excel-soft-blush']
await out('excel-soft-blush', 'main.svg', wrap(blushes.map((c, i) => blush(c, 0.62, i % 2 ? 282 : 118, i < 2 ? 118 : 282)).join(''), soft))
for (const [i, c] of blushes.entries()) {
  await out('excel-soft-blush', `variant-${i + 1}.svg`, wrap(blush(c, 1.2), soft))
  await out('excel-soft-blush', `swatch-${i + 1}.svg`, swatch([c]))
}
console.log('範例 SVG 已產生')
