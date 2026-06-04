import type { PnlColumns } from '../lib/pnl'
import { fmtCurrency, fmtNumber, fmtPct, pctChange } from '../lib/pnl'
import { Delta, Pill } from './ui'

/** Top driver-KPI context strip. All values are auto from Shopify. */
export function KpiStrip({ cols, compact = false }: { cols: PnlColumns; compact?: boolean }) {
  const { actual, prior } = cols
  const items = [
    {
      label: 'Sessions',
      value: fmtNumber(actual.sessions),
      change: prior ? pctChange(actual.sessions, prior.sessions) : null,
    },
    {
      label: 'Conversion rate',
      value: fmtPct(actual.conversionRate, 2),
      change: prior ? pctChange(actual.conversionRate, prior.conversionRate) : null,
    },
    {
      label: 'AOV',
      value: fmtCurrency(actual.aov),
      change: prior ? pctChange(actual.aov, prior.aov) : null,
    },
    {
      label: 'Orders',
      value: fmtNumber(actual.orders),
      change: prior ? pctChange(actual.orders, prior.orders) : null,
    },
  ]

  return (
    <div>
      {!compact && (
        <div className="mb-2 flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-ink-faint">
            Driver KPIs
          </span>
          <Pill tone="shopify" title="Pulled automatically from Shopify">
            <Dot /> from Shopify
          </Pill>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((it) => (
          <div
            key={it.label}
            className="print-card rounded-xl border border-hairline bg-white px-4 py-3 shadow-card"
          >
            <div className="text-[11px] font-medium text-ink-faint">{it.label}</div>
            <div className="tnum mt-1 text-[22px] font-semibold tracking-tight">{it.value}</div>
            <div className="mt-0.5 text-[11px]">
              <Delta change={it.change} polarity="good" /> <span className="text-ink-faint">vs prior</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Dot() {
  return <span className="metatiedye inline-block h-1.5 w-1.5 rounded-full" />
}
