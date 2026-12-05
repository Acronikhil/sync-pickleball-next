'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, EXPENSE_NAMES, type Business } from '@/lib/club/api'
import { ChartCard, ChartTooltip, StatTile } from '@/components/club/charts'
import { SERIES, SURFACE, axis, grid, money, moneyShort, shortDay } from '@/lib/club/chartTheme'

const MONEY_IN = SERIES.violet
const MONEY_OUT = SERIES.orange
const PROFIT = SERIES.aqua
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0)
const hourLabel = (h: number) => (h === 0 ? '12 am' : h < 12 ? `${h} am` : h === 12 ? '12 pm' : `${h - 12} pm`)

/** Days grouped so a long range stays readable: by day, by week, or by month. */
function group(days: Business['days']) {
  const size = days.length <= 31 ? 'day' : days.length <= 92 ? 'week' : 'month'
  const out = new Map<string, { label: string; moneyIn: number; moneyOut: number; profit: number }>()
  for (const d of days) {
    const date = new Date(`${d.day}T12:00:00Z`)
    let key = d.day
    let label = shortDay(d.day)
    if (size === 'week') {
      const monday = new Date(date)
      monday.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
      key = monday.toISOString().slice(0, 10)
      label = `w/c ${shortDay(key)}`
    } else if (size === 'month') {
      key = d.day.slice(0, 7)
      label = date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' })
    }
    const g = out.get(key) ?? { label, moneyIn: 0, moneyOut: 0, profit: 0 }
    g.moneyIn += d.courtRevenue + d.cafeRevenue
    g.moneyOut += d.expenses
    g.profit = g.moneyIn - g.moneyOut
    out.set(key, g)
  }
  return { size, rows: [...out.values()] }
}

/**
 * The money side of the owner's dashboard: profit and loss, where the money
 * goes, the café's own margin and how full the courts are, for the same
 * dates as the rest of the overview.
 */
export function BusinessPanel({ query }: { query: string }) {
  const q = useQuery({ queryKey: ['business', query], queryFn: () => api<Business>(`/admin/insights/business?${query}`) })
  const b = q.data
  if (q.isError) return <p className="mt-6 text-coral">We couldn&apos;t load the money figures. Please try again.</p>
  if (!b) return null

  const revenue = b.courtRevenue + b.cafeRevenue
  const g = group(b.days)
  const per = g.size === 'day' ? 'per day' : g.size === 'week' ? 'per week' : 'per month'
  const maxCategory = Math.max(1, ...b.byCategory.map((c) => c.amount))
  const cafeMargin = b.cafeRevenue - b.cafeSupplies
  const occupancy = pct(b.occupancy.bookedHours, b.occupancy.openHours)

  // The heatmap: open hours only, Monday to Sunday.
  const hours = [...new Set(b.occupancy.slots.map((s) => s.hour))].sort((x, y) => x - y)
  const slot = (w: number, h: number) => b.occupancy.slots.find((s) => s.weekday === w && s.hour === h)
  const busiest = [...b.occupancy.slots].filter((s) => s.open > 0).sort((x, y) => y.booked / y.open - x.booked / x.open)[0]
  const quietest = [...b.occupancy.slots].filter((s) => s.open > 0).sort((x, y) => x.booked / x.open - y.booked / y.open)[0]

  return (
    <section aria-label="Money">
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Money in" value={money(revenue)} sub={`${money(b.courtRevenue)} courts · ${money(b.cafeRevenue)} café`} />
        <StatTile label="Money out" value={money(b.expenses)} sub={b.byCategory[0] ? `Most on ${EXPENSE_NAMES[b.byCategory[0].category].toLowerCase()}` : 'No expenses entered'} />
        <StatTile
          label={b.profit >= 0 ? 'Profit' : 'Loss'}
          value={money(Math.abs(b.profit))}
          sub={revenue > 0 ? `${pct(b.profit, revenue)}% of money in` : undefined}
        />
        <StatTile label="Courts booked" value={`${occupancy}%`} sub={`${b.occupancy.bookedHours.toLocaleString('en-IN')} of ${b.occupancy.openHours.toLocaleString('en-IN')} court-hours`} />
      </div>

      <ChartCard
        className="mt-4"
        title={`Money in and out ${per}`}
        note="Money in is games played and café orders served. Money out is the expenses entered."
        legend={[['Money in', MONEY_IN], ['Money out', MONEY_OUT], ['Profit', PROFIT]]}
        table={{ head: ['', 'Money in', 'Money out', 'Profit'], rows: g.rows.map((r) => [r.label, money(r.moneyIn), money(r.moneyOut), money(r.profit)]) }}
      >
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={g.rows} margin={{ left: -8, right: 4 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={16} />
              <YAxis {...axis} tickFormatter={moneyShort} width={56} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip format={money} />} />
              <Bar isAnimationActive={false} dataKey="moneyIn" name="Money in" fill={MONEY_IN} stroke={SURFACE} strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Bar isAnimationActive={false} dataKey="moneyOut" name="Money out" fill={MONEY_OUT} stroke={SURFACE} strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Line isAnimationActive={false} dataKey="profit" name="Profit" stroke={PROFIT} strokeWidth={2} dot={{ r: 3, fill: PROFIT, stroke: SURFACE, strokeWidth: 2 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title="Where the money goes"
          note="Expenses by type, with each one's share of money out"
          table={{ head: ['Type', 'Amount', 'Share'], rows: b.byCategory.map((c) => [EXPENSE_NAMES[c.category], money(c.amount), `${pct(c.amount, b.expenses)}%`]) }}
        >
          {b.byCategory.length === 0 ? (
            <p className="text-sm text-mist/55">
              No expenses for these dates. <Link href="/club/admin/expenses" className="text-lilac underline-offset-4 hover:underline">Add them in Expenses</Link>.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {b.byCategory.map((c) => (
                <li key={c.category} className="text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="truncate text-mist/80">{EXPENSE_NAMES[c.category]}</span>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {money(c.amount)} <span className="w-10 text-xs font-normal text-mist/45">{pct(c.amount, b.expenses)}%</span>
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-white/5">
                    <div className="h-2 rounded-full" style={{ width: `${(c.amount / maxCategory) * 100}%`, background: MONEY_OUT }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>

        <ChartCard title="The café on its own" note="Café sales against café supplies">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-mist/65">Sales</dt><dd className="font-semibold tabular-nums">{money(b.cafeRevenue)}</dd></div>
            <div className="flex justify-between"><dt className="text-mist/65">Supplies</dt><dd className="font-semibold tabular-nums">{money(b.cafeSupplies)}</dd></div>
            <div className="flex justify-between border-t border-white/10 pt-3"><dt className="text-mist/65">Margin</dt><dd className="font-display text-xl font-bold tabular-nums">{money(cafeMargin)}</dd></div>
          </dl>
          <p className="mt-3 text-sm text-mist/55">
            {b.cafeRevenue > 0 ? `${pct(cafeMargin, b.cafeRevenue)}% of café sales after supplies. ` : ''}
            Average order {money(b.averageCafeOrder)}, average game {money(b.averageGamePrice)}.
          </p>
        </ChartCard>
      </div>

      <ChartCard
        className="mt-4"
        title="How full the courts are"
        note={busiest ? `Busiest: ${WEEKDAYS[busiest.weekday - 1]} ${hourLabel(busiest.hour)} (${pct(busiest.booked, busiest.open)}%). Quietest: ${WEEKDAYS[quietest.weekday - 1]} ${hourLabel(quietest.hour)} (${pct(quietest.booked, quietest.open)}%), a good time for offers.` : 'Share of court-hours booked'}
        table={{
          head: ['', ...hours.map(hourLabel)],
          rows: WEEKDAYS.map((name, i) => [name, ...hours.map((h) => { const s = slot(i + 1, h); return s && s.open ? `${pct(s.booked, s.open)}%` : '·' })]),
        }}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-[3px] text-[10px]">
            <thead>
              <tr>
                <th />
                {hours.map((h) => <th key={h} className="pb-1 font-normal text-mist/45">{h % 2 === 0 ? hourLabel(h).replace(' ', '') : ''}</th>)}
              </tr>
            </thead>
            <tbody>
              {WEEKDAYS.map((name, i) => (
                <tr key={name}>
                  <th className="pr-2 text-left text-xs font-normal text-mist/60">{name}</th>
                  {hours.map((h) => {
                    const s = slot(i + 1, h)
                    const share = s && s.open ? s.booked / s.open : null
                    return (
                      <td
                        key={h}
                        title={share === null ? `${name} ${hourLabel(h)}: closed` : `${name} ${hourLabel(h)}: ${Math.round(share * 100)}% booked (${s!.booked} of ${s!.open} court-hours)`}
                        className="h-7 rounded-md"
                        style={{ background: share === null ? 'transparent' : `rgba(144,133,233,${0.08 + share * 0.92})` }}
                      />
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-mist/50">
            <span>Quiet</span>
            <span className="h-2 w-24 rounded-full" style={{ background: 'linear-gradient(90deg, rgba(144,133,233,0.08), rgba(144,133,233,1))' }} />
            <span>Full</span>
          </div>
        </div>
      </ChartCard>
    </section>
  )
}
