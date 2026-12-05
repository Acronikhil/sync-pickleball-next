'use client'

import type { ReactNode } from 'react'

/** Hover tooltip used by every chart: values in text colours, a colour chip carries identity. */
export function ChartTooltip({ active, payload, label, format = (v: number) => v.toLocaleString('en-IN'), labelFormat = (l: string) => l }: {
  active?: boolean
  payload?: { name: string; value: number; color: string }[]
  label?: string
  format?: (v: number) => string
  labelFormat?: (l: string) => string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-white/10 bg-ink/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="mb-1 font-semibold text-cream">{labelFormat(String(label))}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-mist/80">
          <span className="size-2 rounded-sm" style={{ background: p.color }} aria-hidden />
          {p.name}
          <span className="ml-auto pl-3 font-semibold tabular-nums text-cream">{format(p.value)}</span>
        </p>
      ))}
    </div>
  )
}

export function Legend({ items }: { items: [string, string][] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-mist/70" aria-label="Legend">
      {items.map(([name, color]) => (
        <li key={name} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: color }} aria-hidden />
          {name}
        </li>
      ))}
    </ul>
  )
}

/** A card for one chart, with a table of the same numbers one tap away. */
export function ChartCard({ title, note, legend, table, children, className = '' }: {
  title: string
  note?: string
  legend?: [string, string][]
  table?: { head: string[]; rows: (string | number)[][] }
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-3xl border border-white/10 bg-[#120c25] p-5 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold">{title}</h2>
          {note && <p className="mt-0.5 text-xs text-mist/50">{note}</p>}
        </div>
        {legend && <Legend items={legend} />}
      </div>
      <div className="mt-4">{children}</div>
      {table && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-xs text-mist/50 hover:text-mist/80">See the numbers</summary>
          <div className="mt-2 max-h-72 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[#120c25] text-mist/50">
                <tr>{table.head.map((h, i) => <th key={h} className={`py-1.5 font-semibold ${i ? 'text-right' : ''}`}>{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {table.rows.map((r, i) => (
                  <tr key={i}>{r.map((c, j) => <td key={j} className={`py-1.5 ${j ? 'text-right tabular-nums' : ''}`}>{c}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  )
}

/** A headline number. Sentence-case label, value, and an optional line of context. */
export function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#120c25] p-4">
      <p className="text-xs text-mist/55">{label}</p>
      <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-cream">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-mist/50">{sub}</p>}
    </div>
  )
}

/** One whole split into parts (e.g. orders by destination). 2px gaps, legend with values below. */
export function SegmentedBar({ parts, format = (v: number) => String(v) }: { parts: { name: string; value: number; color: string }[]; format?: (v: number) => string }) {
  const total = parts.reduce((s, p) => s + p.value, 0)
  return (
    <div>
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full bg-white/5" role="img"
        aria-label={parts.map((p) => `${p.name} ${format(p.value)}`).join(', ')}>
        {total > 0 && parts.filter((p) => p.value > 0).map((p) => (
          <div key={p.name} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} title={`${p.name}: ${format(p.value)}`} />
        ))}
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {parts.map((p) => (
          <li key={p.name} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: p.color }} aria-hidden />
            <span className="whitespace-nowrap text-mist/70">{p.name}</span>
            <span className="ml-auto font-semibold tabular-nums">{format(p.value)}</span>
            {total > 0 && <span className="w-9 text-right text-xs text-mist/45">{Math.round((p.value / total) * 100)}%</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Date range buttons, in one row above the charts. */
export function RangePicker({ days, onChange }: { days: number; onChange: (d: number) => void }) {
  return (
    <div className="flex gap-1 rounded-full bg-white/5 p-1" role="radiogroup" aria-label="Date range">
      {[7, 30, 90, 365].map((d) => (
        <button key={d} role="radio" aria-checked={days === d} onClick={() => onChange(d)}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${days === d ? 'bg-white text-night' : 'text-mist/65 hover:text-mist'}`}>
          {d === 365 ? '1 year' : `${d} days`}
        </button>
      ))}
    </div>
  )
}
