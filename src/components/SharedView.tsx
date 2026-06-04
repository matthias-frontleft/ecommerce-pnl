import type { Client, MonthStatus } from '../types'
import type { PnlColumns } from '../lib/pnl'
import { fmtMonthLabel } from '../lib/pnl'
import { FRONTLEFT, CURRENCY } from '../lib/config'
import { KpiStrip } from './KpiStrip'
import { PnlTable } from './PnlTable'
import { Pill } from './ui'

/**
 * The clean, read-only "shared view" — this stands in for the private link a
 * shareholder receives. Print-friendly (see @media print in index.css).
 */
export function SharedView({
  client,
  monthKey,
  cols,
  status,
  commentary,
  notes,
}: {
  client: Client
  monthKey: string
  cols: PnlColumns
  status: MonthStatus
  commentary: string[]
  notes: string
}) {
  return (
    <div className="mx-auto max-w-[1000px] px-6 py-8">
      <div className="print-card overflow-hidden rounded-2xl border border-hairline bg-white shadow-card">
        <div className="metatiedye h-1.5 w-full" />
        <div className="px-8 py-7 sm:px-10">
          {/* Document header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-6">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="metatiedye grid h-7 w-7 place-items-center rounded-md text-white">
                  <span className="text-[13px] font-bold">F</span>
                </div>
                <span className="text-[13px] font-semibold tracking-tight text-ink-soft">
                  {FRONTLEFT.name}
                  <span className="mx-1.5 text-ink-faint">×</span>
                  {client.name}
                </span>
              </div>
              <h1 className="mt-4 text-[28px] font-bold leading-tight tracking-tight">
                Ecommerce P&amp;L
              </h1>
              <p className="mt-1 text-[15px] text-ink-soft">
                {client.name} · {fmtMonthLabel(monthKey)}
              </p>
            </div>
            <div className="text-right">
              {status === 'published' ? (
                <Pill tone="published">Published</Pill>
              ) : (
                <Pill tone="draft">Preview · not yet published</Pill>
              )}
              <p className="mt-2 text-[11px] text-ink-faint">{client.sector}</p>
              <p className="text-[11px] text-ink-faint">Monthly management report</p>
            </div>
          </div>

          {/* KPIs */}
          <div className="pt-6">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.13em] text-ink-faint">
              Trading drivers
            </div>
            <KpiStrip cols={cols} compact />
          </div>

          {/* Commentary */}
          <div className="pt-7">
            <h2 className="mb-2 text-[15px] font-semibold tracking-tight">What moved, and why</h2>
            <div className="space-y-3">
              {commentary.map((p, i) => (
                <p key={i} className="text-[13.5px] leading-relaxed text-ink-soft">
                  {p}
                </p>
              ))}
            </div>
            {notes.trim() && (
              <div className="mt-4 rounded-xl border border-hairline bg-canvas/50 p-4">
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.13em] text-ink-faint">
                  Frontleft notes
                </div>
                <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-soft">
                  {notes}
                </p>
              </div>
            )}
          </div>

          {/* P&L */}
          <div className="pt-7">
            <PnlTable cols={cols} monthKey={monthKey} />
          </div>

          {/* Footnotes */}
          <div className="mt-6 space-y-1 border-t border-hairline pt-4 text-[11px] text-ink-faint">
            <p>
              All figures in {CURRENCY.symbol} ({CURRENCY.code}) and net of VAT / sales tax. Contribution
              format; directly attributable costs only.
            </p>
            <p>
              Prepared by {FRONTLEFT.name} from Shopify data at month close plus client-confirmed
              cost inputs. Private &amp; confidential — for {client.name} shareholders and management.
            </p>
          </div>
        </div>
      </div>

      <div className="no-print mt-4 flex justify-center">
        <button
          onClick={() => window.print()}
          className="rounded-lg border border-hairline bg-white px-4 py-2 text-[13px] font-medium text-ink-soft shadow-sm transition hover:border-stone-300 hover:text-ink"
        >
          Print / Save as PDF
        </button>
      </div>
    </div>
  )
}
