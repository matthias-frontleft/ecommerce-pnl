import type { ManualData, CogsOverride } from '../types'
import type { PnlColumns, PnlResult } from '../lib/pnl'
import { fmtCurrency, fmtMonthShort, fmtPct, pctChange } from '../lib/pnl'
import { Delta, Pill } from './ui'

type Polarity = 'good' | 'bad' | 'neutral'
type RowKind = 'line' | 'deduction' | 'cost' | 'subtotal' | 'final'

interface RowDef {
  key: keyof PnlResult
  label: string
  kind: RowKind
  source?: 'auto' | 'manual' | 'cogs'
  polarity: Polarity
  marginKey?: keyof PnlResult
  marginLabel?: string
}

type Item = { type: 'section'; title: string } | ({ type: 'row' } & RowDef)

const ITEMS: Item[] = [
  { type: 'section', title: 'Revenue' },
  { type: 'row', key: 'grossProductSales', label: 'Gross product sales', kind: 'line', source: 'auto', polarity: 'good' },
  { type: 'row', key: 'discounts', label: 'less Discounts', kind: 'deduction', source: 'auto', polarity: 'bad' },
  { type: 'row', key: 'returns', label: 'less Returns & refunds', kind: 'deduction', source: 'auto', polarity: 'bad' },
  { type: 'row', key: 'shippingIncome', label: 'Shipping income', kind: 'line', source: 'auto', polarity: 'good' },
  { type: 'row', key: 'netRevenue', label: 'Net revenue', kind: 'subtotal', polarity: 'good' },
  { type: 'row', key: 'cogs', label: 'less Product COGS', kind: 'cost', source: 'cogs', polarity: 'bad' },
  { type: 'row', key: 'grossProfit', label: 'Gross profit', kind: 'subtotal', polarity: 'good', marginKey: 'grossMarginPct', marginLabel: 'Gross margin' },

  { type: 'section', title: 'Variable costs' },
  { type: 'row', key: 'paymentFees', label: 'Payment & transaction fees', kind: 'cost', source: 'manual', polarity: 'bad' },
  { type: 'row', key: 'fulfilmentCost', label: 'Shipping & fulfilment cost', kind: 'cost', source: 'manual', polarity: 'bad' },
  { type: 'row', key: 'contributionPre', label: 'Contribution margin, pre-marketing', kind: 'subtotal', polarity: 'good', marginKey: 'contributionPrePct', marginLabel: 'CM % (pre-marketing)' },
  { type: 'row', key: 'marketingSpend', label: 'less Marketing spend (blended)', kind: 'cost', source: 'manual', polarity: 'bad' },
  { type: 'row', key: 'contributionAfter', label: 'Contribution margin, after marketing', kind: 'subtotal', polarity: 'good', marginKey: 'contributionAfterPct', marginLabel: 'CM % (after marketing)' },

  { type: 'section', title: 'Directly attributable fixed costs' },
  { type: 'row', key: 'ecommercePayroll', label: 'Ecommerce payroll', kind: 'cost', source: 'manual', polarity: 'bad' },
  { type: 'row', key: 'appsSoftware', label: 'Apps & software', kind: 'cost', source: 'manual', polarity: 'bad' },
  { type: 'row', key: 'frontleftRetainer', label: 'Frontleft retainer', kind: 'cost', source: 'manual', polarity: 'bad' },
  { type: 'row', key: 'otherDirectOpex', label: 'Other direct opex', kind: 'cost', source: 'manual', polarity: 'bad' },
  { type: 'row', key: 'operatingProfit', label: 'Ecommerce operating profit', kind: 'final', polarity: 'good', marginKey: 'operatingMarginPct', marginLabel: 'Operating margin' },
]

export interface EditingContext {
  manual: ManualData
  carryForward: ManualData | null
  confirmed: Set<keyof ManualData>
  onManualChange: (key: keyof ManualData, value: number) => void
  onConfirm: (key: keyof ManualData) => void
  cogsOverride?: CogsOverride
  shopifyCogs: number | null
  onCogsChange: (value: number) => void
  onCogsRevert: () => void
}

const GRID =
  'grid grid-cols-[minmax(210px,1.7fr)_minmax(120px,1.15fr)_minmax(88px,1fr)_minmax(64px,0.72fr)_minmax(88px,1fr)_minmax(64px,0.72fr)_minmax(88px,1fr)]'

export function PnlTable({
  cols,
  monthKey,
  editing,
  showSourceTags = false,
}: {
  cols: PnlColumns
  monthKey: string
  editing?: EditingContext
  showSourceTags?: boolean
}) {
  return (
    <div className="print-card overflow-x-auto rounded-2xl border border-hairline bg-white shadow-card">
      <div className="min-w-[760px]">
        {/* Header row */}
        <div className={`${GRID} border-b border-hairline px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-faint`}>
          <div>Line item</div>
          <div className="text-right text-ink">Actual · {fmtMonthShort(monthKey)}</div>
          <div className="text-right">Prior mo</div>
          <div className="text-right">Δ MoM</div>
          <div className="text-right">YoY</div>
          <div className="text-right">Δ YoY</div>
          <div className="text-right">YTD</div>
        </div>

        {ITEMS.map((item, idx) => {
          if (item.type === 'section') {
            return (
              <div
                key={`s-${idx}`}
                className="bg-canvas/60 px-5 pb-1.5 pt-3 text-[10.5px] font-semibold uppercase tracking-[0.13em] text-ink-faint"
              >
                {item.title}
              </div>
            )
          }
          return (
            <Row
              key={item.key}
              def={item}
              cols={cols}
              editing={editing}
              showSourceTags={showSourceTags}
            />
          )
        })}
      </div>
    </div>
  )
}

function Row({
  def,
  cols,
  editing,
  showSourceTags,
}: {
  def: RowDef
  cols: PnlColumns
  editing?: EditingContext
  showSourceTags?: boolean
}) {
  const { actual, prior, yoy, ytd } = cols
  const isSub = def.kind === 'subtotal'
  const isFinal = def.kind === 'final'
  const negativeDisplay = def.kind === 'deduction' || def.kind === 'cost'

  const av = actual[def.key] as number
  const pv = prior ? (prior[def.key] as number) : null
  const yv = yoy ? (yoy[def.key] as number) : null
  const tv = ytd[def.key] as number

  const rowBg = isFinal
    ? 'bg-canvas/70'
    : isSub
      ? 'bg-canvas/40'
      : 'bg-white'
  const labelCls = isFinal
    ? 'text-[14px] font-bold'
    : isSub
      ? 'text-[13px] font-semibold'
      : 'text-[13px] text-ink-soft'

  const editableManual = !!editing && def.source === 'manual'
  const editableCogs = !!editing && def.source === 'cogs'

  return (
    <div
      className={`${GRID} items-center border-b border-hairline px-5 ${
        isFinal ? 'py-3' : 'py-2'
      } ${rowBg} ${isFinal ? 'relative' : ''}`}
    >
      {isFinal && <span className="metatiedye absolute inset-y-0 left-0 w-1" />}

      {/* Label */}
      <div className={`flex items-center gap-2 ${labelCls}`}>
        <span className={isFinal ? 'metatiedye-text' : ''}>{def.label}</span>
        {showSourceTags && def.source === 'auto' && (
          <Pill tone="shopify" title="Pulled automatically from Shopify">
            Shopify
          </Pill>
        )}
        {showSourceTags && def.source === 'manual' && <Pill tone="manual">manual</Pill>}
        {showSourceTags && def.source === 'cogs' && (
          <Pill tone="shopify" title="From Shopify, but override-able">
            Shopify · editable
          </Pill>
        )}
      </div>

      {/* Actual */}
      <div className="text-right">
        {editableManual ? (
          <ManualCell def={def} editing={editing!} value={av} />
        ) : editableCogs ? (
          <CogsCell editing={editing!} value={av} />
        ) : (
          <Value n={av} negativeDisplay={negativeDisplay} bold={isSub || isFinal} emphasise={isFinal} />
        )}
      </div>

      {/* Prior */}
      <div className="text-right">
        <Value n={pv} negativeDisplay={negativeDisplay} muted />
      </div>
      {/* Δ MoM */}
      <div className="text-right text-[12px]">
        <Delta change={pctChange(av, pv)} polarity={def.polarity} />
      </div>
      {/* YoY */}
      <div className="text-right">
        <Value n={yv} negativeDisplay={negativeDisplay} muted />
      </div>
      {/* Δ YoY */}
      <div className="text-right text-[12px]">
        <Delta change={pctChange(av, yv)} polarity={def.polarity} />
      </div>
      {/* YTD */}
      <div className="text-right">
        <Value n={tv} negativeDisplay={negativeDisplay} bold={isSub || isFinal} />
      </div>

      {/* Margin sub-row spanning under the subtotal/final */}
      {def.marginKey && (
        <MarginRow def={def} cols={cols} />
      )}
    </div>
  )
}

function MarginRow({ def, cols }: { def: RowDef; cols: PnlColumns }) {
  const mk = def.marginKey!
  const a = cols.actual[mk] as number
  const p = cols.prior ? (cols.prior[mk] as number) : null
  const y = cols.yoy ? (cols.yoy[mk] as number) : null
  const t = cols.ytd[mk] as number
  const ptDelta = (cur: number, base: number | null) =>
    base === null ? null : (cur - base) // express margin change in points
  const ptStr = (d: number | null) => {
    if (d === null) return '—'
    const v = d * 100
    return `${v > 0 ? '+' : ''}${v.toFixed(1)}pt`
  }
  const ptCls = (d: number | null) => {
    if (d === null || Math.abs(d) < 0.0005) return 'text-ink-faint'
    return d > 0 ? 'text-positive' : 'text-loss'
  }

  return (
    <div className="col-span-full mt-1 grid grid-cols-[minmax(210px,1.7fr)_minmax(120px,1.15fr)_minmax(88px,1fr)_minmax(64px,0.72fr)_minmax(88px,1fr)_minmax(64px,0.72fr)_minmax(88px,1fr)]">
      <div className="text-[11px] italic text-ink-faint">{def.marginLabel}</div>
      <div className="tnum text-right text-[12px] font-medium text-ink-soft">{fmtPct(a)}</div>
      <div className="tnum text-right text-[11.5px] text-ink-faint">{p === null ? '—' : fmtPct(p)}</div>
      <div className={`tnum text-right text-[11px] ${ptCls(ptDelta(a, p))}`}>{ptStr(ptDelta(a, p))}</div>
      <div className="tnum text-right text-[11.5px] text-ink-faint">{y === null ? '—' : fmtPct(y)}</div>
      <div className={`tnum text-right text-[11px] ${ptCls(ptDelta(a, y))}`}>{ptStr(ptDelta(a, y))}</div>
      <div className="tnum text-right text-[11.5px] text-ink-soft">{fmtPct(t)}</div>
    </div>
  )
}

function Value({
  n,
  negativeDisplay = false,
  bold = false,
  muted = false,
  emphasise = false,
}: {
  n: number | null
  negativeDisplay?: boolean
  bold?: boolean
  muted?: boolean
  emphasise?: boolean
}) {
  if (n === null || Number.isNaN(n)) return <span className="tnum text-ink-faint">—</span>
  const display = negativeDisplay ? -Math.abs(n) : n
  const isLoss = !negativeDisplay && n < 0 // a genuinely negative result
  let cls = 'text-ink'
  if (muted) cls = 'text-ink-faint'
  if (negativeDisplay) cls = muted ? 'text-ink-faint' : 'text-ink-soft'
  if (isLoss) cls = 'text-loss'
  return (
    <span
      className={`tnum ${cls} ${bold ? 'font-semibold' : ''} ${emphasise ? 'text-[16px] font-bold' : ''}`}
    >
      {fmtCurrency(display)}
    </span>
  )
}

// --- editable cells ---------------------------------------------------------

function NumberInput({
  value,
  onChange,
}: {
  value: number
  onChange: (v: number) => void
}) {
  return (
    <div className="relative inline-block w-full">
      <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[12px] text-ink-faint">
        €
      </span>
      <input
        type="text"
        inputMode="numeric"
        className="cell-input pl-5 text-[13px]"
        value={value === 0 ? '' : String(Math.round(value))}
        placeholder="0"
        onChange={(e) => {
          const cleaned = e.target.value.replace(/[^0-9.-]/g, '')
          const n = cleaned === '' ? 0 : Number(cleaned)
          onChange(Number.isNaN(n) ? 0 : n)
        }}
      />
    </div>
  )
}

function ManualCell({
  def,
  editing,
  value,
}: {
  def: RowDef
  editing: EditingContext
  value: number
}) {
  const key = def.key as keyof ManualData
  const cf = editing.carryForward ? editing.carryForward[key] : null
  const confirmed = editing.confirmed.has(key)
  const isCarried = cf !== null && !confirmed && Math.round(value) === Math.round(cf)
  const isAdjusted = cf !== null && Math.round(value) !== Math.round(cf)

  return (
    <div>
      <NumberInput value={value} onChange={(v) => editing.onManualChange(key, v)} />
      <div className="mt-0.5 flex items-center justify-end gap-1.5">
        {isCarried && (
          <>
            <Pill tone="manual" title={`Pre-filled from last month (${fmtCurrency(cf!)})`}>
              carried fwd
            </Pill>
            <button
              onClick={() => editing.onConfirm(key)}
              className="rounded border border-hairline bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-ink-soft hover:border-violet-300 hover:text-ink"
            >
              Confirm
            </button>
          </>
        )}
        {isAdjusted && (
          <span className="text-[10.5px] text-ink-faint">adj. from {fmtCurrency(cf!)}</span>
        )}
        {!isCarried && !isAdjusted && confirmed && (
          <span className="text-[10.5px] text-emerald-600">confirmed</span>
        )}
      </div>
    </div>
  )
}

function CogsCell({ editing, value }: { editing: EditingContext; value: number }) {
  const overridden = !!editing.cogsOverride
  const pulled = editing.shopifyCogs
  const needsEntry = (pulled === null || pulled === 0) && !overridden

  return (
    <div>
      <NumberInput value={value} onChange={(v) => editing.onCogsChange(v)} />
      <div className="mt-0.5 flex items-center justify-end gap-1.5">
        {needsEntry && (
          <Pill tone="warn" title="Shopify returned no cost — manual entry required">
            needs entry
          </Pill>
        )}
        {overridden && (
          <>
            <Pill tone="manual" title={`Pulled from Shopify: ${pulled === null ? '—' : fmtCurrency(pulled)}`}>
              edited
            </Pill>
            <button
              onClick={editing.onCogsRevert}
              className="rounded border border-hairline bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-ink-soft hover:border-violet-300 hover:text-ink"
            >
              Revert
            </button>
          </>
        )}
        {!overridden && !needsEntry && (
          <span className="text-[10.5px] text-ink-faint">from Shopify</span>
        )}
      </div>
    </div>
  )
}
