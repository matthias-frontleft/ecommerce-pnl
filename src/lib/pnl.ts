// ---------------------------------------------------------------------------
// P&L COMPUTATION
//
// All maths lives here in plain code — the UI only renders the output and the
// AI commentary only narrates it (numbers are NEVER computed inside an LLM).
// Contribution format (not statutory): we walk from gross sales down to
// ecommerce operating profit, exposing every subtotal and its margin.
// ---------------------------------------------------------------------------

import type { AutoData, ManualData, MonthRecord, Client } from '../types'
import { CURRENCY } from './config'

export interface PnlResult {
  // driver KPIs
  sessions: number
  orders: number
  conversionRate: number // ratio (orders / sessions)
  aov: number // net revenue / orders

  // revenue
  grossProductSales: number
  discounts: number
  returns: number
  shippingIncome: number
  netRevenue: number

  cogs: number
  grossProfit: number
  grossMarginPct: number

  paymentFees: number
  fulfilmentCost: number
  contributionPre: number
  contributionPrePct: number

  marketingSpend: number
  contributionAfter: number
  contributionAfterPct: number

  ecommercePayroll: number
  appsSoftware: number
  frontleftRetainer: number
  otherDirectOpex: number
  operatingProfit: number
  operatingMarginPct: number
}

/** Effective COGS = manual override if set, else the Shopify-pulled value (0 if null). */
export function effectiveCogs(record: MonthRecord): number {
  if (record.cogsOverride) return record.cogsOverride.value
  return record.auto.shopifyCogs ?? 0
}

export function computePnl(auto: AutoData, manual: ManualData, cogs: number): PnlResult {
  const netRevenue =
    auto.grossProductSales - auto.discounts - auto.returns + auto.shippingIncome
  const grossProfit = netRevenue - cogs
  const contributionPre = grossProfit - manual.paymentFees - manual.fulfilmentCost
  const contributionAfter = contributionPre - manual.marketingSpend
  const fixed =
    manual.ecommercePayroll +
    manual.appsSoftware +
    manual.frontleftRetainer +
    manual.otherDirectOpex
  const operatingProfit = contributionAfter - fixed

  const pct = (n: number) => (netRevenue ? n / netRevenue : 0)

  return {
    sessions: auto.sessions,
    orders: auto.orders,
    conversionRate: auto.sessions ? auto.orders / auto.sessions : 0,
    aov: auto.orders ? netRevenue / auto.orders : 0,

    grossProductSales: auto.grossProductSales,
    discounts: auto.discounts,
    returns: auto.returns,
    shippingIncome: auto.shippingIncome,
    netRevenue,

    cogs,
    grossProfit,
    grossMarginPct: pct(grossProfit),

    paymentFees: manual.paymentFees,
    fulfilmentCost: manual.fulfilmentCost,
    contributionPre,
    contributionPrePct: pct(contributionPre),

    marketingSpend: manual.marketingSpend,
    contributionAfter,
    contributionAfterPct: pct(contributionAfter),

    ecommercePayroll: manual.ecommercePayroll,
    appsSoftware: manual.appsSoftware,
    frontleftRetainer: manual.frontleftRetainer,
    otherDirectOpex: manual.otherDirectOpex,
    operatingProfit,
    operatingMarginPct: pct(operatingProfit),
  }
}

export function computeRecord(record: MonthRecord): PnlResult {
  return computePnl(record.auto, record.manual, effectiveCogs(record))
}

/** Sum a set of PnlResults into a single YTD aggregate (margins recomputed). */
export function aggregate(results: PnlResult[]): PnlResult {
  const z = (key: keyof PnlResult) => results.reduce((s, r) => s + (r[key] as number), 0)
  const netRevenue = z('netRevenue')
  const pct = (n: number) => (netRevenue ? n / netRevenue : 0)
  const grossProfit = z('grossProfit')
  const contributionPre = z('contributionPre')
  const contributionAfter = z('contributionAfter')
  const operatingProfit = z('operatingProfit')
  const orders = z('orders')
  const sessions = z('sessions')
  return {
    sessions,
    orders,
    conversionRate: sessions ? orders / sessions : 0,
    aov: orders ? netRevenue / orders : 0,
    grossProductSales: z('grossProductSales'),
    discounts: z('discounts'),
    returns: z('returns'),
    shippingIncome: z('shippingIncome'),
    netRevenue,
    cogs: z('cogs'),
    grossProfit,
    grossMarginPct: pct(grossProfit),
    paymentFees: z('paymentFees'),
    fulfilmentCost: z('fulfilmentCost'),
    contributionPre,
    contributionPrePct: pct(contributionPre),
    marketingSpend: z('marketingSpend'),
    contributionAfter,
    contributionAfterPct: pct(contributionAfter),
    ecommercePayroll: z('ecommercePayroll'),
    appsSoftware: z('appsSoftware'),
    frontleftRetainer: z('frontleftRetainer'),
    otherDirectOpex: z('otherDirectOpex'),
    operatingProfit,
    operatingMarginPct: pct(operatingProfit),
  }
}

// --- month-key helpers --------------------------------------------------------

export function priorMonthKey(key: string): string {
  const [y, m] = key.split('-').map(Number)
  const d = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
  return d
}

export function yoyMonthKey(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return `${y - 1}-${String(m).padStart(2, '0')}`
}

/** Calendar-year-to-date month keys up to and including `key`. */
export function ytdMonthKeys(key: string): string[] {
  const [y, m] = key.split('-').map(Number)
  const keys: string[] = []
  for (let mm = 1; mm <= m; mm++) keys.push(`${y}-${String(mm).padStart(2, '0')}`)
  return keys
}

/**
 * Build the four comparison columns for a client + selected month.
 * `liveRecord` lets the caller pass the in-progress (edited) version of the
 * selected month so the Actual/YTD columns reflect unsaved edits.
 */
export interface PnlColumns {
  actual: PnlResult
  prior: PnlResult | null
  yoy: PnlResult | null
  ytd: PnlResult
}

export function buildColumns(
  client: Client,
  monthKey: string,
  liveRecord?: MonthRecord,
): PnlColumns {
  const find = (k: string) => client.months.find((m) => m.month === k)
  const resolve = (k: string): MonthRecord | undefined =>
    liveRecord && k === monthKey ? liveRecord : find(k)

  const actualRec = resolve(monthKey)!
  const priorRec = find(priorMonthKey(monthKey))
  const yoyRec = find(yoyMonthKey(monthKey))

  const ytdResults = ytdMonthKeys(monthKey)
    .map((k) => resolve(k))
    .filter((r): r is MonthRecord => !!r)
    .map(computeRecord)

  return {
    actual: computeRecord(actualRec),
    prior: priorRec ? computeRecord(priorRec) : null,
    yoy: yoyRec ? computeRecord(yoyRec) : null,
    ytd: aggregate(ytdResults),
  }
}

// --- formatting ---------------------------------------------------------------

const currencyFmt = new Intl.NumberFormat(CURRENCY.locale, {
  style: 'currency',
  currency: CURRENCY.code,
  maximumFractionDigits: 0,
})

export function fmtCurrency(n: number): string {
  return currencyFmt.format(Math.round(n))
}

export function fmtCurrencySigned(n: number): string {
  // shows a leading minus for negatives; used for deduction lines we present as negative
  return currencyFmt.format(Math.round(n))
}

export function fmtPct(ratio: number, digits = 1): string {
  return `${(ratio * 100).toFixed(digits)}%`
}

export function fmtNumber(n: number): string {
  return new Intl.NumberFormat(CURRENCY.locale, { maximumFractionDigits: 0 }).format(n)
}

/** Percentage change between two values; null if base is missing/zero. */
export function pctChange(current: number, base: number | undefined | null): number | null {
  if (base === undefined || base === null || base === 0) return null
  return (current - base) / Math.abs(base)
}

export function fmtPctChange(change: number | null): string {
  if (change === null) return '—'
  const sign = change > 0 ? '+' : ''
  return `${sign}${(change * 100).toFixed(1)}%`
}

export function fmtMonthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number)
  const date = new Date(y, m - 1, 1)
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

export function fmtMonthShort(key: string): string {
  const [y, m] = key.split('-').map(Number)
  const date = new Date(y, m - 1, 1)
  return date.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })
}
