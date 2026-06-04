// ---------------------------------------------------------------------------
// Domain types for the Ecommerce P&L.
//
// The data model is split into three buckets so a real Shopify integration can
// later replace `mockData.ts` without touching the UI:
//   - `auto`   : pulled from Shopify at month close (read-only in the UI)
//   - `manual` : entered/confirmed by the client finance team
//   - `cogs`   : pulled from Shopify but override-able by finance
// Everything is stored in EUR, net of VAT/sales tax.
// ---------------------------------------------------------------------------

export type MonthStatus = 'draft' | 'submitted' | 'published'

/** Auto fields — pulled from Shopify. Read-only in the app. */
export interface AutoData {
  // Driver KPIs
  sessions: number
  orders: number
  // sessions, orders -> conversionRate; netRevenue/orders -> AOV (derived in lib/pnl)

  // Revenue build
  grossProductSales: number
  discounts: number // positive magnitude of discounts given
  returns: number // positive magnitude of returns & refunds
  shippingIncome: number

  // COGS pulled from Shopify. May be 0/null if cost data isn't maintained in Shopify.
  shopifyCogs: number | null
}

/** Manual fields — entered/confirmed by client finance. */
export interface ManualData {
  paymentFees: number
  fulfilmentCost: number // carrier + 3PL + packaging
  marketingSpend: number // single BLENDED total (no per-channel breakout)
  ecommercePayroll: number
  appsSoftware: number
  frontleftRetainer: number
  otherDirectOpex: number
}

/** COGS override applied on top of the Shopify-pulled value. */
export interface CogsOverride {
  value: number
  // when set, the UI shows the "edited" marker and offers revert-to-pulled
}

export interface MonthRecord {
  /** ISO month key, e.g. "2026-05" */
  month: string
  status: MonthStatus
  auto: AutoData
  manual: ManualData
  /** Manual override of the Shopify COGS figure, if finance has set one. */
  cogsOverride?: CogsOverride
}

export interface Client {
  id: string
  name: string
  /** Short descriptor shown in the header, e.g. "Beauty & skincare · DTC". */
  sector: string
  /** Currency symbol — single-currency per the spec, kept as config. */
  months: MonthRecord[]
}

export type Role = 'finance' | 'admin'
export type ViewMode = 'edit' | 'shared'
