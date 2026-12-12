import { Gift, Package, ShoppingBag, Sparkles, UtensilsCrossed, Shirt, type LucideIcon } from 'lucide-react'

/** categories.json 的 icon 欄位對應的圖示；新增分頁時可在這裡加 */
export const ICONS: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  gift: Gift,
  food: UtensilsCrossed,
  fashion: Shirt,
  bag: ShoppingBag,
}
export const iconFor = (name: string) => ICONS[name] ?? Package
