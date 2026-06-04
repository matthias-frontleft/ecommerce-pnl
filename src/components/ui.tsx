import type { ReactNode } from 'react'
import { fmtPctChange } from '../lib/pnl'

/** Small pill used for status, source, and tags. */
export function Pill({
  children,
  tone = 'neutral',
  title,
}: {
  children: ReactNode
  tone?: 'neutral' | 'shopify' | 'manual' | 'draft' | 'submitted' | 'published' | 'warn' | 'accent'
  title?: string
}) {
  const tones: Record<string, string> = {
    neutral: 'bg-stone-100 text-ink-soft border-stone-200',
    shopify: 'bg-violet-50 text-violet-700 border-violet-200',
    manual: 'bg-amber-50 text-amber-700 border-amber-200',
    draft: 'bg-stone-100 text-ink-soft border-stone-300',
    submitted: 'bg-sky-50 text-sky-700 border-sky-200',
    published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warn: 'bg-orange-50 text-orange-700 border-orange-200',
    accent: 'bg-violet-50 text-violet-700 border-violet-200',
  }
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

/**
 * Coloured % delta. `polarity` decides which direction is "good":
 * for a board P&L a cost going UP is bad (red), revenue going up is good (green).
 * Flat changes are muted. (This reads more correctly to a finance audience than
 * blanket "positive = green".)
 */
export function Delta({
  change,
  polarity = 'good',
}: {
  change: number | null
  polarity?: 'good' | 'bad' | 'neutral'
}) {
  if (change === null) return <span className="text-ink-faint">—</span>
  const flat = Math.abs(change) < 0.005
  let cls = 'text-ink-faint'
  if (!flat && polarity !== 'neutral') {
    const improves = polarity === 'good' ? change > 0 : change < 0
    cls = improves ? 'text-positive' : 'text-loss'
  }
  return <span className={`tnum ${cls}`}>{fmtPctChange(change)}</span>
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <span className="text-[10.5px] font-semibold uppercase tracking-[0.13em] text-ink-faint">
      {children}
    </span>
  )
}
