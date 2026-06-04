// ---------------------------------------------------------------------------
// SANITY-CHECK FLAGS
//
// These WARN, they don't block. They populate the "Review before sharing"
// panel so finance/Frontleft catch fat-finger errors and missing inputs before
// the report goes to shareholders.
// ---------------------------------------------------------------------------

import type { ManualData, MonthRecord } from '../types'
import { computeRecord, effectiveCogs, fmtPct } from './pnl'

export type FlagLevel = 'warn' | 'info'

export interface Flag {
  level: FlagLevel
  message: string
}

const MANUAL_LABELS: Record<keyof ManualData, string> = {
  paymentFees: 'Payment & transaction fees',
  fulfilmentCost: 'Shipping & fulfilment cost',
  marketingSpend: 'Marketing spend',
  ecommercePayroll: 'Ecommerce payroll',
  appsSoftware: 'Apps & software',
  frontleftRetainer: 'Frontleft retainer',
  otherDirectOpex: 'Other direct opex',
}

export function validate(record: MonthRecord): Flag[] {
  const flags: Flag[] = []
  const r = computeRecord(record)
  const cogs = effectiveCogs(record)

  // Gross margin out of plausible band
  if (r.grossMarginPct > 0.95) {
    flags.push({
      level: 'warn',
      message: `Gross margin is ${fmtPct(r.grossMarginPct)} — implausibly high. Check COGS.`,
    })
  }
  if (r.grossMarginPct < 0) {
    flags.push({
      level: 'warn',
      message: `Gross margin is negative (${fmtPct(r.grossMarginPct)}). COGS exceeds net revenue.`,
    })
  }

  // COGS = 0 while there are sales
  if (cogs === 0 && r.netRevenue > 0) {
    flags.push({
      level: 'warn',
      message:
        'COGS is €0 while there are sales. Shopify returned no cost — enter COGS manually before sharing.',
    })
  }

  // Operating margin implausible
  if (r.operatingMarginPct > 0.45) {
    flags.push({
      level: 'warn',
      message: `Operating margin is ${fmtPct(r.operatingMarginPct)} — unusually high for DTC. Confirm all costs are entered.`,
    })
  }
  if (r.operatingMarginPct < -0.15) {
    flags.push({
      level: 'warn',
      message: `Operating margin is ${fmtPct(r.operatingMarginPct)} — a steep loss. Confirm before sharing.`,
    })
  }

  // Empty manual fields
  ;(Object.keys(MANUAL_LABELS) as (keyof ManualData)[]).forEach((k) => {
    const v = record.manual[k]
    if (v === undefined || v === null || Number.isNaN(v) || v === 0) {
      flags.push({
        level: 'warn',
        message: `${MANUAL_LABELS[k]} is empty — confirm it's genuinely €0.`,
      })
    }
  })

  return flags
}
