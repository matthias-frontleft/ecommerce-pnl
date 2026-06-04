import type { Client, Role, ViewMode } from '../types'
import { FRONTLEFT } from '../lib/config'
import { fmtMonthShort } from '../lib/pnl'

export function Header({
  clients,
  clientId,
  onClientChange,
  monthKeys,
  monthKey,
  onMonthChange,
  role,
  onRoleChange,
  viewMode,
  onViewModeChange,
}: {
  clients: Client[]
  clientId: string
  onClientChange: (id: string) => void
  monthKeys: string[]
  monthKey: string
  onMonthChange: (k: string) => void
  role: Role
  onRoleChange: (r: Role) => void
  viewMode: ViewMode
  onViewModeChange: (v: ViewMode) => void
}) {
  return (
    <div className="no-print sticky top-0 z-20 border-b border-hairline bg-canvas/85 backdrop-blur">
      <div className="metatiedye h-1 w-full" />
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-6 gap-y-3 px-6 py-3">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="metatiedye grid h-7 w-7 place-items-center rounded-md text-white">
            <span className="text-[13px] font-bold">F</span>
          </div>
          <div className="leading-tight">
            <div className="text-[15px] font-bold tracking-tight">{FRONTLEFT.name}</div>
            <div className="text-[10.5px] text-ink-faint">{FRONTLEFT.tagline}</div>
          </div>
        </div>

        <div className="h-7 w-px bg-hairline" />

        {/* Client switcher */}
        <label className="flex items-center gap-2 text-[13px]">
          <span className="text-ink-faint">Client</span>
          <select
            value={clientId}
            onChange={(e) => onClientChange(e.target.value)}
            className="rounded-md border border-hairline bg-white px-2.5 py-1.5 font-medium shadow-sm outline-none focus:border-violet-400"
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        {/* Month switcher */}
        <label className="flex items-center gap-2 text-[13px]">
          <span className="text-ink-faint">Month</span>
          <select
            value={monthKey}
            onChange={(e) => onMonthChange(e.target.value)}
            className="rounded-md border border-hairline bg-white px-2.5 py-1.5 font-medium shadow-sm outline-none focus:border-violet-400"
          >
            {[...monthKeys].reverse().map((k) => (
              <option key={k} value={k}>
                {fmtMonthShort(k)}
              </option>
            ))}
          </select>
        </label>

        <div className="ml-auto flex items-center gap-3">
          {/* Role toggle */}
          <Segmented
            label="Role"
            value={role}
            onChange={(v) => onRoleChange(v as Role)}
            options={[
              { value: 'finance', label: 'Client finance' },
              { value: 'admin', label: 'Frontleft admin' },
            ]}
          />
          {/* View mode toggle */}
          <Segmented
            value={viewMode}
            onChange={(v) => onViewModeChange(v as ViewMode)}
            options={[
              { value: 'edit', label: 'Edit / close' },
              { value: 'shared', label: 'Shared view' },
            ]}
          />
        </div>
      </div>
    </div>
  )
}

function Segmented({
  label,
  value,
  onChange,
  options,
}: {
  label?: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <div className="flex items-center gap-2">
      {label && <span className="text-[11px] text-ink-faint">{label}</span>}
      <div className="flex rounded-md border border-hairline bg-white p-0.5 shadow-sm">
        {options.map((o) => {
          const active = o.value === value
          return (
            <button
              key={o.value}
              onClick={() => onChange(o.value)}
              className={`rounded px-2.5 py-1 text-[12px] font-medium transition ${
                active ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'
              }`}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
