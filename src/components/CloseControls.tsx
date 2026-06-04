import type { MonthStatus, Role } from '../types'
import { REPORTING_TARGET_WORKING_DAY } from '../lib/config'
import { fmtMonthLabel } from '../lib/pnl'
import { Pill } from './ui'

/** Nth working day (Mon–Fri) of the month AFTER the given month key. */
function reportDueDate(monthKey: string, workingDay: number): Date {
  const [y, m] = monthKey.split('-').map(Number)
  // month after the close month (m is 1-based; new Date month is 0-based → m == next month)
  let count = 0
  const d = new Date(y, m, 1)
  while (true) {
    const dow = d.getDay()
    if (dow !== 0 && dow !== 6) count++
    if (count >= workingDay) break
    d.setDate(d.getDate() + 1)
  }
  return d
}

const STATUS_LABEL: Record<MonthStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted by finance',
  published: 'Reviewed & published',
}
const STATUS_TONE: Record<MonthStatus, 'draft' | 'submitted' | 'published'> = {
  draft: 'draft',
  submitted: 'submitted',
  published: 'published',
}

const STEPS: MonthStatus[] = ['draft', 'submitted', 'published']

export function CloseControls({
  monthKey,
  status,
  role,
  onStatusChange,
}: {
  monthKey: string
  status: MonthStatus
  role: Role
  onStatusChange: (s: MonthStatus) => void
}) {
  const due = reportDueDate(monthKey, REPORTING_TARGET_WORKING_DAY)
  const dueLabel = due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {/* Status stepper */}
      <div className="flex items-center gap-1.5">
        {STEPS.map((s, i) => {
          const reached = STEPS.indexOf(status) >= i
          return (
            <div key={s} className="flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${reached ? 'bg-ink' : 'bg-stone-300'}`}
              />
              {i < STEPS.length - 1 && <span className="h-px w-4 bg-stone-300" />}
            </div>
          )
        })}
      </div>
      <Pill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Pill>

      {/* WD5 target */}
      <span className="text-[11.5px] text-ink-faint">
        Target: out by Working Day {REPORTING_TARGET_WORKING_DAY} ·{' '}
        <span className="font-medium text-ink-soft">{dueLabel}</span>
      </span>

      {/* Actions */}
      <div className="ml-auto flex items-center gap-2">
        {role === 'finance' && status === 'draft' && (
          <ActionBtn primary onClick={() => onStatusChange('submitted')}>
            Submit month
          </ActionBtn>
        )}
        {role === 'finance' && status === 'submitted' && (
          <ActionBtn onClick={() => onStatusChange('draft')}>Reopen</ActionBtn>
        )}
        {role === 'admin' && status === 'submitted' && (
          <ActionBtn primary onClick={() => onStatusChange('published')}>
            Review & publish
          </ActionBtn>
        )}
        {role === 'admin' && status === 'draft' && (
          <span className="text-[11.5px] italic text-ink-faint">
            Awaiting finance submission for {fmtMonthLabel(monthKey)}
          </span>
        )}
        {role === 'admin' && status === 'published' && (
          <ActionBtn onClick={() => onStatusChange('submitted')}>Unpublish</ActionBtn>
        )}
        {role === 'finance' && status === 'published' && (
          <span className="text-[11.5px] italic text-ink-faint">Published by Frontleft — locked</span>
        )}
      </div>
    </div>
  )
}

function ActionBtn({
  children,
  onClick,
  primary = false,
}: {
  children: React.ReactNode
  onClick: () => void
  primary?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={
        primary
          ? 'rounded-lg bg-ink px-3.5 py-1.5 text-[12.5px] font-semibold text-white shadow-sm transition hover:bg-ink/90'
          : 'rounded-lg border border-hairline bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-ink-soft transition hover:border-stone-300 hover:text-ink'
      }
    >
      {children}
    </button>
  )
}
