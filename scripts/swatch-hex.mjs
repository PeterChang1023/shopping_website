// 由色票圖中央區域取平均色，輸出 { "images/...swatch-1.webp": "#RRGGBB" }
// 用法：node scripts/swatch-hex.mjs public/images/products/canmake-*/swatch-*.webp
import sharp from 'sharp'
const out = {}
for (const f of process.argv.slice(2)) {
  const img = sharp(f)
  const { width, height } = await img.metadata()
  const w = Math.max(1, Math.round(width * 0.4)), h = Math.max(1, Math.round(height * 0.4))
  const { channels } = await img.extract({ left: Math.round((width - w) / 2), top: Math.round((height - h) / 2), width: w, height: h }).stats()
  const hex = '#' + channels.slice(0, 3).map((c) => Math.round(c.mean).toString(16).padStart(2, '0')).join('').toUpperCase()
  out[f.replace(/^public\//, '')] = hex
}
console.log(JSON.stringify(out, null, 1))
