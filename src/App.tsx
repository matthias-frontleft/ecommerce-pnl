import { useEffect, useMemo, useState } from 'react'
import type { CogsOverride, ManualData, MonthStatus, Role, ViewMode } from './types'
import { CLIENTS_DATA, MONTH_KEYS, SELECTED_MONTH } from './data/mockData'
import { buildColumns, fmtMonthLabel, priorMonthKey } from './lib/pnl'
import { buildCommentary } from './lib/commentary'
import { validate } from './lib/validation'
import { CURRENCY } from './lib/config'
import { Header } from './components/Header'
import { KpiStrip } from './components/KpiStrip'
import { CommentaryPanel } from './components/CommentaryPanel'
import { ReviewPanel } from './components/ReviewPanel'
import { PnlTable, type EditingContext } from './components/PnlTable'
import { CloseControls } from './components/CloseControls'
import { SharedView } from './components/SharedView'
import { Pill } from './components/ui'

// Seed Frontleft notes for the demo story month.
const SEED_NOTES: Record<string, string> = {
  'aurelia:2026-05':
    'We deliberately pulled back the April promo cadence this month. The revenue dip is expected and healthy — April’s discount-led volume was margin-dilutive. Recommend holding the leaner marketing mix into June and protecting AOV rather than chasing sessions.',
}

export default function App() {
  const [clientId, setClientId] = useState('aurelia')
  const [monthKey, setMonthKey] = useState(SELECTED_MONTH)
  const [role, setRole] = useState<Role>('finance')
  const [viewMode, setViewMode] = useState<ViewMode>('edit')

  const client = useMemo(() => CLIENTS_DATA.find((c) => c.id === clientId)!, [clientId])
  const record = useMemo(
    () => client.months.find((m) => m.month === monthKey)!,
    [client, monthKey],
  )
  const priorRecord = useMemo(
    () => client.months.find((m) => m.month === priorMonthKey(monthKey)) ?? null,
    [client, monthKey],
  )

  // --- working (editable) state for the selected month ---
  const [manualWork, setManualWork] = useState<ManualData>(record.manual)
  const [cogsOverrideWork, setCogsOverrideWork] = useState<CogsOverride | undefined>(
    record.cogsOverride,
  )
  const [confirmed, setConfirmed] = useState<Set<keyof ManualData>>(new Set())
  const [statusWork, setStatusWork] = useState<MonthStatus>(record.status)
  const [notes, setNotes] = useState<Record<string, string>>(SEED_NOTES)

  // Reset working state whenever the client/month changes.
  useEffect(() => {
    setManualWork(record.manual)
    setCogsOverrideWork(record.cogsOverride)
    setConfirmed(new Set())
    setStatusWork(record.status)
  }, [record])

  const liveRecord = useMemo(
    () => ({ ...record, manual: manualWork, cogsOverride: cogsOverrideWork, status: statusWork }),
    [record, manualWork, cogsOverrideWork, statusWork],
  )

  const cols = useMemo(
    () => buildColumns(client, monthKey, liveRecord),
    [client, monthKey, liveRecord],
  )
  const flags = useMemo(() => validate(liveRecord), [liveRecord])
  const commentary = useMemo(() => buildCommentary(cols, monthKey), [cols, monthKey])

  const noteKey = `${clientId}:${monthKey}`
  const notesText = notes[noteKey] ?? ''

  const canEditInputs = viewMode === 'edit' && role === 'finance' && statusWork !== 'published'

  const editing: EditingContext | undefined = canEditInputs
    ? {
        manual: manualWork,
        carryForward: priorRecord ? priorRecord.manual : null,
        confirmed,
        onManualChange: (key, value) => {
          setManualWork((m) => ({ ...m, [key]: value }))
          setConfirmed((c) => new Set(c).add(key))
        },
        onConfirm: (key) => setConfirmed((c) => new Set(c).add(key)),
        cogsOverride: cogsOverrideWork,
        shopifyCogs: record.auto.shopifyCogs,
        onCogsChange: (value) => setCogsOverrideWork({ value }),
        onCogsRevert: () => setCogsOverrideWork(undefined),
      }
    : undefined

  const confirmAll = () => {
    const all = Object.keys(manualWork) as (keyof ManualData)[]
    setConfirmed(new Set(all))
  }

  return (
    <div className="min-h-full">
      <Header
        clients={CLIENTS_DATA}
        clientId={clientId}
        onClientChange={setClientId}
        monthKeys={MONTH_KEYS}
        monthKey={monthKey}
        onMonthChange={setMonthKey}
        role={role}
        onRoleChange={setRole}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {viewMode === 'shared' ? (
        <SharedView
          client={client}
          monthKey={monthKey}
          cols={cols}
          status={statusWork}
          commentary={commentary}
          notes={notesText}
        />
      ) : (
        <main className="mx-auto max-w-[1180px] space-y-6 px-6 py-7">
          {/* Report meta + close controls */}
          <div className="print-card rounded-2xl border border-hairline bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-[22px] font-bold tracking-tight">{client.name}</h1>
                  <Pill tone="neutral">{client.sector}</Pill>
                </div>
                <p className="mt-0.5 text-[14px] text-ink-soft">
                  Monthly Ecommerce P&amp;L · <span className="font-medium">{fmtMonthLabel(monthKey)}</span>
                </p>
              </div>
              <div className="text-right text-[11px] text-ink-faint">
                Viewing as{' '}
                <span className="font-semibold text-ink-soft">
                  {role === 'finance' ? 'Client finance' : 'Frontleft admin'}
                </span>
                <br />
                {canEditInputs ? 'manual inputs editable' : 'inputs locked'}
              </div>
            </div>
            <div className="mt-4 border-t border-hairline pt-4">
              <CloseControls
                monthKey={monthKey}
                status={statusWork}
                role={role}
                onStatusChange={setStatusWork}
              />
            </div>
          </div>

          <KpiStrip cols={cols} />

          <CommentaryPanel
            paragraphs={commentary}
            notes={notesText}
            onNotesChange={(v) => setNotes((n) => ({ ...n, [noteKey]: v }))}
            role={role}
            editable={viewMode === 'edit'}
          />

          {canEditInputs && (
            <div className="space-y-2">
              <ReviewPanel flags={flags} />
              {editing && editing.carryForward && (
                <div className="flex items-center justify-between rounded-xl border border-hairline bg-white px-4 py-2.5 text-[12.5px] shadow-card">
                  <span className="text-ink-soft">
                    Manual fields pre-filled from {fmtMonthLabel(priorMonthKey(monthKey))}. Confirm
                    or adjust each.
                  </span>
                  <button
                    onClick={confirmAll}
                    className="rounded-lg border border-hairline bg-white px-3 py-1.5 text-[12px] font-medium text-ink-soft hover:border-violet-300 hover:text-ink"
                  >
                    Confirm all carried-forward
                  </button>
                </div>
              )}
            </div>
          )}

          <PnlTable
            cols={cols}
            monthKey={monthKey}
            editing={editing}
            showSourceTags={viewMode === 'edit'}
          />

          <p className="px-1 text-[11px] text-ink-faint">
            All figures in {CURRENCY.symbol} ({CURRENCY.code}) and net of VAT / sales tax.
            Contribution format · directly attributable costs only. AUTO fields are pulled from
            Shopify at month close; MANUAL fields are confirmed by client finance.
          </p>
        </main>
      )}
    </div>
  )
}
