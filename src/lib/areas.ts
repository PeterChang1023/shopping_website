import type { Area } from '../types'

export const GEO_AREA_ID = 'geo'

export const AREAS: Area[] = [
  { id: GEO_AREA_ID, label: '目前手機定位', searchPrefix: '', origin: '' },
  { id: 'harajuku', label: '東京・原宿/表參道', searchPrefix: '原宿 表参道', origin: '原宿駅' },
  { id: 'shinjuku', label: '東京・新宿', searchPrefix: '新宿', origin: '新宿駅' },
  { id: 'shibuya', label: '東京・澀谷', searchPrefix: '渋谷', origin: '渋谷駅' },
  { id: 'ginza', label: '東京・銀座', searchPrefix: '銀座', origin: '銀座駅' },
  { id: 'namba', label: '大阪・心齋橋/難波', searchPrefix: '心斎橋 難波', origin: 'なんば駅' },
  { id: 'umeda', label: '大阪・梅田', searchPrefix: '梅田', origin: '大阪駅' },
  { id: 'kawaramachi', label: '京都・河原町', searchPrefix: '京都 河原町', origin: '京都河原町駅' },
  { id: 'tenjin', label: '福岡・天神', searchPrefix: '福岡 天神', origin: '西鉄福岡（天神）駅' },
]

export const findArea = (id: string) => AREAS.find((a) => a.id === id) ?? AREAS[2]
