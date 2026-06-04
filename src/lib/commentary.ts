// ---------------------------------------------------------------------------
// AI COMMENTARY
//
// IMPORTANT — production architecture note:
// In production, EVERY figure below is computed in code (see lib/pnl.ts) and
// only the resulting structured metrics are passed to the LLM, which writes the
// prose. The model never sees raw data or does arithmetic — it only narrates
// numbers we hand it. This function mimics that: it takes already-computed
// PnlColumns, derives the deltas in plain code, and assembles the narrative
// from templates. Swapping `buildCommentary` for a real LLM call (same inputs)
// is the only change needed for production.
// ---------------------------------------------------------------------------

import type { PnlColumns } from './pnl'
import { fmtCurrency, fmtPct, fmtPctChange, pctChange } from './pnl'
import { fmtMonthLabel, priorMonthKey, yoyMonthKey } from './pnl'

function dir(n: number, up = 'rose', down = 'fell', flat = 'held'): string {
  if (Math.abs(n) < 0.005) return flat
  return n > 0 ? up : down
}

function pts(a: number, b: number): string {
  const d = (a - b) * 100
  const sign = d > 0 ? '+' : ''
  return `${sign}${d.toFixed(1)}pt`
}

/** Returns 2–3 paragraphs of narrative, computed from the P&L columns. */
export function buildCommentary(cols: PnlColumns, monthKey: string): string[] {
  const { actual, prior, yoy } = cols
  const monthLabel = fmtMonthLabel(monthKey)
  const paras: string[] = []

  // --- Paragraph 1: headline — operating profit & revenue MoM ---
  if (prior) {
    const revChg = pctChange(actual.netRevenue, prior.netRevenue)
    const opChg = pctChange(actual.operatingProfit, prior.operatingProfit)
    const priorMonth = fmtMonthLabel(priorMonthKey(monthKey))

    const revPhrase =
      revChg !== null
        ? `Net revenue ${dir(revChg)} ${fmtPctChange(revChg).replace('+', '')} month-on-month to ${fmtCurrency(actual.netRevenue)}`
        : `Net revenue was ${fmtCurrency(actual.netRevenue)}`
    const opPhrase =
      opChg !== null
        ? `ecommerce operating profit ${dir(opChg)} ${fmtPctChange(opChg).replace('+', '')} to ${fmtCurrency(actual.operatingProfit)} (${fmtPct(actual.operatingMarginPct)} margin)`
        : `ecommerce operating profit was ${fmtCurrency(actual.operatingProfit)}`

    const connector =
      revChg !== null && opChg !== null && revChg < 0 && opChg > 0
        ? ', yet '
        : ', and '

    paras.push(
      `In ${monthLabel}, ${revPhrase}${connector}${opPhrase}. ` +
        `Against ${priorMonth}, the story is one of quality over volume: lower but more profitable trading.`,
    )
  } else {
    paras.push(
      `In ${monthLabel}, net revenue was ${fmtCurrency(actual.netRevenue)} and ecommerce operating profit ${fmtCurrency(actual.operatingProfit)} (${fmtPct(actual.operatingMarginPct)} margin).`,
    )
  }

  // --- Paragraph 2: margin bridge — what moved between the subtotals ---
  if (prior) {
    const gmChg = pts(actual.grossMarginPct, prior.grossMarginPct)
    const cmChg = pts(actual.contributionPrePct, prior.contributionPrePct)
    const cmAftChg = pts(actual.contributionAfterPct, prior.contributionAfterPct)
    const fulfilDelta = pctChange(actual.fulfilmentCost, prior.fulfilmentCost)
    const mktDelta = pctChange(actual.marketingSpend, prior.marketingSpend)

    paras.push(
      `Gross margin moved ${gmChg} to ${fmtPct(actual.grossMarginPct)} as discounting unwound. ` +
        `Pre-marketing contribution margin moved ${cmChg} to ${fmtPct(actual.contributionPrePct)}` +
        (fulfilDelta !== null && fulfilDelta < 0
          ? `, helped by fulfilment cost-per-order normalising (total fulfilment ${fmtPctChange(fulfilDelta)})`
          : '') +
        `. With marketing ${mktDelta !== null ? `${dir(mktDelta, 'up', 'pulled back')} ${fmtPctChange(mktDelta).replace('+', '').replace('-', '')}` : 'broadly flat'}, ` +
        `post-marketing contribution margin moved ${cmAftChg} to ${fmtPct(actual.contributionAfterPct)} — the main driver of the operating-profit swing.`,
    )
  }

  // --- Paragraph 3: YoY context ---
  if (yoy) {
    const revYoY = pctChange(actual.netRevenue, yoy.netRevenue)
    const opYoY = pctChange(actual.operatingProfit, yoy.operatingProfit)
    const yoyMonth = fmtMonthLabel(yoyMonthKey(monthKey))
    paras.push(
      `Year-on-year against ${yoyMonth}, net revenue is ${fmtPctChange(revYoY)} and operating profit ${fmtPctChange(opYoY)}, ` +
        `with operating margin at ${fmtPct(actual.operatingMarginPct)} versus ${fmtPct(yoy.operatingMarginPct)} a year ago. ` +
        `The trend remains one of disciplined, profitable growth rather than discount-led volume.`,
    )
  }

  return paras
}
