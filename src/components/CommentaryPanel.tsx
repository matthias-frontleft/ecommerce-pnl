import type { Role } from '../types'
import { Pill } from './ui'

/**
 * Commentary block: AI-generated summary (read-only) + an editable
 * "Frontleft notes" block that only Super Admin can edit.
 */
export function CommentaryPanel({
  paragraphs,
  notes,
  onNotesChange,
  role,
  editable,
}: {
  paragraphs: string[]
  notes: string
  onNotesChange: (v: string) => void
  role: Role
  editable: boolean
}) {
  const canEditNotes = role === 'admin' && editable
  return (
    <div className="print-card rounded-2xl border border-hairline bg-white p-6 shadow-card">
      <div className="mb-3 flex items-center gap-2">
        <h2 className="text-[15px] font-semibold tracking-tight">What moved, and why</h2>
        <Pill tone="accent" title="Generated narrative — every figure is computed in code, not by the model">
          <span className="metatiedye-text font-semibold">AI summary</span>
        </Pill>
      </div>
      <div className="space-y-3">
        {paragraphs.map((p, i) => (
          <p key={i} className="text-[13.5px] leading-relaxed text-ink-soft">
            {p}
          </p>
        ))}
      </div>

      <div className="mt-5 border-t border-hairline pt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-ink-faint">
            Frontleft notes
          </span>
          {canEditNotes ? (
            <Pill tone="accent">editable</Pill>
          ) : (
            <Pill tone="neutral" title="Only Frontleft (Super Admin) can edit these notes">
              {role === 'admin' ? 'locked in shared view' : 'Frontleft only'}
            </Pill>
          )}
        </div>
        {canEditNotes ? (
          <textarea
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            rows={4}
            placeholder="Add Frontleft's view on top of the AI summary — context, risks, recommended actions…"
            className="w-full resize-y rounded-lg border border-hairline bg-canvas/40 p-3 text-[13.5px] leading-relaxed text-ink outline-none focus:border-violet-400 focus:bg-white"
          />
        ) : notes.trim() ? (
          <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-soft">{notes}</p>
        ) : (
          <p className="text-[13px] italic text-ink-faint">No Frontleft notes added for this month.</p>
        )}
      </div>
    </div>
  )
}
