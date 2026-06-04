import type { Flag } from '../lib/validation'

/** "Review before sharing" — warns (doesn't block) on sanity-check failures. */
export function ReviewPanel({ flags }: { flags: Flag[] }) {
  if (flags.length === 0) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
        <div className="flex items-center gap-2 text-[13px] font-medium text-emerald-800">
          <Check /> All sanity checks passed — ready to share.
        </div>
      </div>
    )
  }
  return (
    <div className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4">
      <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-orange-800">
        <Warn /> Review before sharing · {flags.length} {flags.length === 1 ? 'item' : 'items'}
      </div>
      <ul className="space-y-1.5">
        {flags.map((f, i) => (
          <li key={i} className="flex items-start gap-2 text-[12.5px] text-orange-900/90">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-orange-400" />
            {f.message}
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-[11.5px] text-orange-700/80">
        These are warnings, not blockers — you can still submit and publish.
      </p>
    </div>
  )
}

function Check() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function Warn() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
