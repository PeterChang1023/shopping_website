import { MapPin } from 'lucide-react'
import type { Store } from '../types'
import { mapsSearchUrl } from '../lib/utils'

export default function StoreTags({ stores, prefix, small }: { stores: Store[]; prefix: string; small?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {stores.map((s) => (
        <a
          key={s.id}
          href={mapsSearchUrl(`${prefix} ${s.mapQuery}`.trim())}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`inline-flex items-center gap-0.5 rounded-full border border-[#f1d6dc] bg-rose-soft font-medium text-rose-brand transition hover:border-rose-brand ${
            small ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
          }`}
        >
          <MapPin className={small ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
          {s.name}
        </a>
      ))}
    </div>
  )
}
