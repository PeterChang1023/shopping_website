export default function Tags({ tags, sample, size = 'sm' }: { tags?: string[]; sample?: boolean; size?: 'xs' | 'sm' }) {
  const all = [...(tags ?? []), ...(sample ? ['範例'] : [])]
  if (!all.length) return null
  const cls = size === 'xs' ? 'px-1.5 py-px text-[10px]' : 'px-2 py-0.5 text-[11px]'
  return (
    <div className="flex flex-wrap gap-1">
      {all.map((t) => (
        <span
          key={t}
          className={`rounded-full ${cls} ${t === '範例' ? 'bg-gray-100 text-ink-3' : 'bg-rose-soft text-rose-brand'}`}
        >
          {t}
        </span>
      ))}
    </div>
  )
}
