# Frontleft · Ecommerce P&L (prototype)

A board-grade **monthly** ecommerce P&L that Frontleft produces for its Shopify
clients and shares with the client's CEO, shareholders and management. This is a
monthly *close* — not a live dashboard. Data is pulled once a month from Shopify,
the client's finance team fills in the costs Shopify can't know, and the result
is a clean, shareable P&L with commentary.

Single-page React app (Vite + TypeScript + Tailwind). **All data is mocked** in
`src/data/mockData.ts` — no Shopify connection, no backend.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
```

## Demo guide

Use the header controls:

- **Role** — `Client finance` can edit/confirm the manual inputs and submit the
  month; `Frontleft admin` (Super Admin) sees everything and can edit the
  "Frontleft notes" on top of the AI summary.
- **Client** — 3 invented brands, all with the identical fixed P&L structure
  (Aurelia Skincare, Tindra Home, Folk & Field).
- **Month** — 29 months of data (Jan 2024 → May 2026) so YoY & YTD are full.
- **Edit / close ↔ Shared view** — the Shared view is the read-only, print-ready
  document a shareholder receives (use *Print / Save as PDF*).

The default month (**Aurelia · May 2026**) is the demo story: revenue dipped
−7.2% MoM off an aggressive April promo, but operating profit rose **+83%** as
discounting unwound, returns normalised, fulfilment cost-per-order settled and
marketing was pulled back (contribution margin after marketing +11.5pt).

Things to try as **Client finance** on the May draft:
- The four fixed-cost rows are pre-filled from April and tagged **carried fwd** —
  hit *Confirm* (or *Confirm all carried-forward*).
- **COGS** is pulled from Shopify but editable — type a new value to see the
  **edited** marker + *Revert*.
- The **Review before sharing** panel warns (doesn't block) on sanity failures.
- **Submit month** → switch to *Frontleft admin* → **Review & publish**.

## Architecture

| Concern | File |
| --- | --- |
| Mock data (the only file that knows numbers aren't real) | `src/data/mockData.ts` |
| All P&L maths, comparatives, formatting | `src/lib/pnl.ts` |
| Sanity-check flags | `src/lib/validation.ts` |
| AI commentary (computed in code, narrated from templates) | `src/lib/commentary.ts` |
| Config constants (currency, brand, SLA) | `src/lib/config.ts` |

**Auto vs manual.** `AutoData` = pulled from Shopify (read-only). `ManualData` =
finance-confirmed. COGS is auto-pulled but override-able. A real integration
replaces `buildClient()` in `mockData.ts` with API calls; the UI is unchanged.

**Commentary.** Every figure is computed in `lib/pnl.ts`; the model would only
*narrate* numbers handed to it — it never does arithmetic. `buildCommentary()`
mimics this and is a drop-in seam for a real LLM call (see the comment in
`src/lib/commentary.ts`).

## Notes
- Single currency (`€`), configurable in `src/lib/config.ts`. All figures net of
  VAT / sales tax.
- Contribution format (not statutory): gross sales → net revenue → gross profit →
  contribution margin (pre/after marketing) → ecommerce operating profit.
- Deltas are coloured by *favourability* (a cost falling is green), which reads
  more correctly to a finance audience than blanket "positive = green".

## Out of scope (intentionally not built)
Live daily Sessions×CR×AOV dashboard, real Shopify/auth/backend, per-SKU/category
COGS (blended only; the data model is left open to it).
