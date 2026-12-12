import { useEffect, useState } from 'react'
import { useLocalStorage } from './storage'

export const DEFAULT_RATE = 0.205

interface RateState {
  /** 使用者手動設定的匯率；null 表示使用即時匯率 */
  custom: number | null
}

export function useJpyTwdRate() {
  const [stored, setStored] = useLocalStorage<RateState>('jp-shop:rate', { custom: null })
  const [live, setLive] = useState<number | null>(null)
  const [status, setStatus] = useState<'loading' | 'live' | 'fallback'>('loading')

  useEffect(() => {
    let alive = true
    fetch('https://open.er-api.com/v6/latest/JPY')
      .then((r) => r.json())
      .then((d) => {
        const v = d?.rates?.TWD
        if (!alive) return
        if (typeof v === 'number' && v > 0) {
          setLive(Number(v.toFixed(4)))
          setStatus('live')
        } else setStatus('fallback')
      })
      .catch(() => alive && setStatus('fallback'))
    return () => {
      alive = false
    }
  }, [])

  const rate = stored.custom ?? live ?? DEFAULT_RATE
  return {
    rate,
    isCustom: stored.custom !== null,
    status,
    liveRate: live,
    setCustom: (v: number | null) => setStored({ custom: v }),
  }
}
