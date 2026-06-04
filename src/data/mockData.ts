// ---------------------------------------------------------------------------
// MOCK DATA LAYER
//
// This file is the ONLY place that knows numbers aren't real. It fabricates a
// Shopify-shaped dataset that a production app would fetch from the Shopify
// Admin API (auto fields) + a finance-input store (manual fields).
//
// Everything is generated deterministically (no Math.random) so the demo is
// stable across reloads. Figures are built so they reconcile:
//   orders        = netRevenue / AOV(net)
//   sessions      = orders / conversionRate
//   netRevenue    = grossProductSales − discounts − returns + shippingIncome
//   grossProfit   = netRevenue − COGS         (margin tuned to a target %)
// A real integration replaces buildClient() with API calls; the UI never
// changes.
// ---------------------------------------------------------------------------

import type { Client, MonthRecord, MonthStatus } from '../types'

const FIRST_YEAR = 2024
const FIRST_MONTH = 1 // January 2024
const NUM_MONTHS = 29 // → through May 2026

/** The month currently "at close" — opens in Draft. */
export const SELECTED_MONTH = '2026-05'

// Seasonal demand multipliers by calendar month (Jan..Dec). Clear Q4 peak.
const SEASONAL = [0.8, 0.82, 0.92, 0.97, 1.0, 0.98, 0.94, 0.96, 1.05, 1.16, 1.45, 1.7]

interface ClientParams {
  id: string
  name: string
  sector: string
  baseNet: number // ~ trend net revenue at seasonal 1.0, first year
  annualGrowth: number
  aovNet: number
  baseCR: number
  grossMargin: number
  discountRate: number
  returnRate: number
  shipPerOrder: number
  paymentRate: number
  fulfilPerOrder: number
  marketingPct: number
  // fixed costs (2024 base; escalated per year except the Frontleft retainer)
  payroll: number
  apps: number
  retainer: number
  otherOpex: number
}

const CLIENTS: ClientParams[] = [
  {
    id: 'aurelia',
    name: 'Aurelia Skincare',
    sector: 'Beauty & skincare · DTC',
    baseNet: 420_000,
    annualGrowth: 0.16,
    aovNet: 58,
    baseCR: 0.026,
    grossMargin: 0.615,
    discountRate: 0.1,
    returnRate: 0.06,
    shipPerOrder: 2.5,
    paymentRate: 0.029,
    fulfilPerOrder: 4.4,
    marketingPct: 0.19,
    payroll: 39_000,
    apps: 6_200,
    retainer: 6_500,
    otherOpex: 7_800,
  },
  {
    id: 'tindra',
    name: 'Tindra Home',
    sector: 'Scandinavian homeware · DTC',
    baseNet: 720_000,
    annualGrowth: 0.09,
    aovNet: 145,
    baseCR: 0.018,
    grossMargin: 0.54,
    discountRate: 0.08,
    returnRate: 0.09,
    shipPerOrder: 8,
    paymentRate: 0.028,
    fulfilPerOrder: 18,
    marketingPct: 0.16,
    payroll: 56_000,
    apps: 8_400,
    retainer: 8_500,
    otherOpex: 12_500,
  },
  {
    id: 'folkfield',
    name: 'Folk & Field',
    sector: 'Outdoor apparel · DTC',
    baseNet: 300_000,
    annualGrowth: 0.12,
    aovNet: 92,
    baseCR: 0.021,
    grossMargin: 0.58,
    discountRate: 0.11,
    returnRate: 0.1,
    shipPerOrder: 5,
    paymentRate: 0.03,
    fulfilPerOrder: 7.5,
    marketingPct: 0.21,
    payroll: 30_000,
    apps: 4_800,
    retainer: 5_000,
    otherOpex: 6_200,
  },
]

// --- deterministic "noise" so generated months look organic but are stable ---
function hash(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  // map to [0,1)
  return ((h >>> 0) % 100000) / 100000
}
/** deterministic value in [-amp, amp] */
function jitter(seed: string, amp: number): number {
  return (hash(seed) - 0.5) * 2 * amp
}

function monthKey(index: number): string {
  const m0 = (FIRST_MONTH - 1) + index
  const year = FIRST_YEAR + Math.floor(m0 / 12)
  const month = (m0 % 12) + 1
  return `${year}-${String(month).padStart(2, '0')}`
}

function yearEscalation(year: number): number {
  // fixed-cost creep: ~6%/yr from the 2024 base
  return Math.pow(1.06, year - FIRST_YEAR)
}

function round(n: number): number {
  return Math.round(n)
}

function buildMonth(p: ClientParams, index: number): MonthRecord {
  const key = monthKey(index)
  const [yearStr, monthStr] = key.split('-')
  const year = Number(yearStr)
  const calMonth = Number(monthStr) // 1..12
  const seasonal = SEASONAL[calMonth - 1]
  const growth = Math.pow(1 + p.annualGrowth, index / 12)

  // Net revenue along trend + small deterministic noise.
  const netRevenue = round(
    p.baseNet * seasonal * growth * (1 + jitter(`${p.id}-net-${key}`, 0.04)),
  )

  // CR lifts modestly in peak season; AOV drifts a touch with noise.
  const cr = p.baseCR * (1 + (seasonal - 1) * 0.3) * (1 + jitter(`${p.id}-cr-${key}`, 0.05))
  const aov = p.aovNet * (1 + jitter(`${p.id}-aov-${key}`, 0.03))

  const orders = round(netRevenue / aov)
  const sessions = round(orders / cr)

  // Revenue build, derived so it reconciles to netRevenue.
  const shippingIncome = round(orders * p.shipPerOrder)
  const discountRate = p.discountRate * (1 + (seasonal - 1) * 0.5) // discount harder in peak
  const returnRate = p.returnRate
  const productNet = netRevenue - shippingIncome
  const grossProductSales = round(productNet / (1 - discountRate - returnRate))
  const discounts = round(grossProductSales * discountRate)
  const returns = round(grossProductSales * returnRate)

  // COGS tuned to the target gross margin (slightly worse in peak discounting).
  const marginPress = (seasonal - 1) * 0.04
  const grossMargin = p.grossMargin - marginPress
  const shopifyCogs = round(netRevenue * (1 - grossMargin))

  // Manual costs.
  const esc = yearEscalation(year)
  const fulfilSurcharge = seasonal > 1.3 ? 1.15 : 1.0 // peak carrier surcharges
  const manual = {
    paymentFees: round(netRevenue * p.paymentRate),
    fulfilmentCost: round(orders * p.fulfilPerOrder * fulfilSurcharge),
    marketingSpend: round(netRevenue * (p.marketingPct + (seasonal - 1) * 0.04)),
    ecommercePayroll: round(p.payroll * esc),
    appsSoftware: round(p.apps * esc),
    frontleftRetainer: p.retainer, // contractual, flat
    otherDirectOpex: round(p.otherOpex * esc * (1 + jitter(`${p.id}-opex-${key}`, 0.06))),
  }

  const status: MonthStatus = key === SELECTED_MONTH ? 'draft' : 'published'

  return {
    month: key,
    status,
    auto: {
      sessions,
      orders,
      grossProductSales,
      discounts,
      returns,
      shippingIncome,
      shopifyCogs,
    },
    manual,
  }
}

// ---------------------------------------------------------------------------
// CURATED STORY (Aurelia, the demo client)
//
// April 2026 was a margin-dilutive spring promo: heavy discounting + a big
// blended marketing push bought revenue cheaply. May 2026 (the selected month)
// dips on revenue but operating profit jumps, because discounting unwinds,
// returns normalise, fulfilment cost-per-order settles and marketing is pulled
// back. This gives the commentary a real "we stopped buying unprofitable
// revenue" story. Fixed costs are left as generated, so they carry forward
// unchanged into May (demonstrating carry-forward defaults).
// ---------------------------------------------------------------------------
function applyAureliaStory(months: MonthRecord[]) {
  const byKey = (k: string) => months.find((m) => m.month === k)!

  // --- April 2026: promo spike, margin compressed ---
  const apr = byKey('2026-04')
  {
    const orders = 10_800
    const aov = 56.7 // AOV depressed by promo
    const netRevenue = round(orders * aov) // 612,360
    const shippingIncome = round(orders * 2.4)
    const discountRate = 0.16
    const returnRate = 0.07
    const grossProductSales = round((netRevenue - shippingIncome) / (1 - discountRate - returnRate))
    apr.auto = {
      sessions: 360_000, // CR ≈ 3.0% on promo-driven traffic
      orders,
      grossProductSales,
      discounts: round(grossProductSales * discountRate),
      returns: round(grossProductSales * returnRate),
      shippingIncome,
      shopifyCogs: round(netRevenue * (1 - 0.57)), // margin squeezed to ~57%
    }
    apr.manual = {
      ...apr.manual,
      paymentFees: round(netRevenue * 0.029),
      fulfilmentCost: round(orders * 4.8), // slightly elevated under promo volume
      marketingSpend: round(netRevenue * 0.24), // aggressive blended push
    }
  }

  // --- May 2026: revenue dips, margin & operating profit recover ---
  const may = byKey('2026-05')
  {
    const orders = 9_240
    const aov = 61.5 // AOV recovers as discounting unwinds
    const netRevenue = round(orders * aov) // 568,260  (−7.2% MoM)
    const shippingIncome = round(orders * 2.5)
    const discountRate = 0.09
    const returnRate = 0.055
    const grossProductSales = round((netRevenue - shippingIncome) / (1 - discountRate - returnRate))
    may.auto = {
      sessions: 362_000, // CR ≈ 2.55% — fewer discount-chasers, better quality
      orders,
      grossProductSales,
      discounts: round(grossProductSales * discountRate),
      returns: round(grossProductSales * returnRate),
      shippingIncome,
      shopifyCogs: round(netRevenue * (1 - 0.615)), // margin back to ~61.5%
    }
    may.manual = {
      ...may.manual,
      // fixed costs (payroll/apps/retainer/otherOpex) intentionally left equal
      // to April so they show as "carried forward" in the UI.
      ecommercePayroll: apr.manual.ecommercePayroll,
      appsSoftware: apr.manual.appsSoftware,
      frontleftRetainer: apr.manual.frontleftRetainer,
      otherDirectOpex: apr.manual.otherDirectOpex,
      paymentFees: round(netRevenue * 0.029),
      fulfilmentCost: round(orders * 4.3), // cost-per-order normalised
      marketingSpend: round(netRevenue * 0.185), // pulled back post-promo
    }
  }
}

function buildClient(p: ClientParams): Client {
  const months: MonthRecord[] = []
  for (let i = 0; i < NUM_MONTHS; i++) months.push(buildMonth(p, i))
  if (p.id === 'aurelia') applyAureliaStory(months)
  return { id: p.id, name: p.name, sector: p.sector, months }
}

export const CLIENTS_DATA: Client[] = CLIENTS.map(buildClient)

/** Convenience: a sorted list of available month keys (all clients share these). */
export const MONTH_KEYS: string[] = CLIENTS_DATA[0].months.map((m) => m.month)
