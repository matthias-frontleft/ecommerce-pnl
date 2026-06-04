// App-wide configuration constants.

/** Single reporting currency. Swap here to re-denominate the whole app. */
export const CURRENCY = {
  symbol: '€',
  code: 'EUR',
  locale: 'en-IE', // formats with €, comma thousands, period decimal
} as const

/** Consultancy producing the report. */
export const FRONTLEFT = {
  name: 'Frontleft',
  tagline: 'Ecommerce P&L · Monthly close',
} as const

/** Target SLA: report delivered by Working Day 5 of the following month. */
export const REPORTING_TARGET_WORKING_DAY = 5
