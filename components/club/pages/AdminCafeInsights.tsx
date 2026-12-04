'use client'

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, type CafeInsights } from '@/lib/club/api'
import { ChartCard, ChartTooltip, RangePicker, SegmentedBar, StatTile } from '@/components/club/charts'
import { bucket } from '@/lib/club/buckets'
import { CAFE, SERIES, axis, grid, money, moneyShort } from '@/lib/club/chartTheme'
import { lastDays } from '@/lib/club/range'

const PLACE = { COURT: ['To the court', SERIES.violet], TABLE: ['At a table', SERIES.aqua], PICKUP: ['Picked up', SERIES.orange] } as const
const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'am' : 'pm'}`

/** How the café is doing: money, busy hours, what sells, and how it ties in with games. */
export function AdminCafeInsights() {
  const [days, setDays] = useState(30)
  const range = lastDays(days)
  const q = useQuery({ queryKey: ['cafe-insights', range.query], queryFn: () => api<CafeInsights>(`/admin/insights/cafe?${range.query}`) })
  const c = q.data
  const b = c ? bucket(c.days) : null
  const per = b?.size === 'day' ? 'per day' : b?.size === 'week' ? 'per week' : 'per month'
  // Show the hours the café actually works, not an empty night.
  const busy = c?.hours.filter((h) => h.orders > 0) ?? []
  const first = Math.min(8, ...busy.map((h) => h.hour))
  const last = Math.max(22, ...busy.map((h) => h.hour))
  const hours = c?.hours.filter((h) => h.hour >= first && h.hour <= last).map((h) => ({ ...h, label: hourLabel(h.hour) })) ?? []
  const crossSell = c && c.playersWhoPlayed > 0 ? Math.round((c.playersWhoOrderedAfterPlaying / c.playersWhoPlayed) * 100) : null
  const topMax = Math.max(1, ...(c?.topItems.map((i) => i.qty) ?? [1]))

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold">Café insights</h1>
        <RangePicker days={days} onChange={setDays} />
      </div>
      {q.isLoading && <p className="mt-6 text-mist/50">Adding things up…</p>}
      {c && b && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Café revenue" value={money(c.revenue)} sub={`${money(c.paidInMoney)} paid · ${c.chipsUsed.toLocaleString('en-IN')} in Dinks`} />
            <StatTile label="Orders served" value={String(c.orders)} sub={c.cancelled ? `${c.cancelled} cancelled` : 'None cancelled'} />
            <StatTile label="Average order" value={money(c.averageOrder)} />
            <StatTile label="Players who also ate or drank" value={crossSell === null ? 'None yet' : `${crossSell}%`}
              sub={c.playersWhoPlayed ? `${c.playersWhoOrderedAfterPlaying} of ${c.playersWhoPlayed} who played ordered that day` : 'No games yet in this period'} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <ChartCard
              title={`Café revenue ${per}`}
              table={{ head: ['', 'Orders', 'Revenue'], rows: b.rows.map((r) => [r.label, r.cafeOrders, money(r.cafeRevenue)]) }}
            >
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={b.rows} margin={{ left: -8, right: 4 }}>
                    <CartesianGrid {...grid} />
                    <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={16} />
                    <YAxis {...axis} tickFormatter={moneyShort} width={52} />
                    <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip format={money} />} />
                    <Bar isAnimationActive={false} dataKey="cafeRevenue" name="Café" fill={CAFE} radius={[4, 4, 0, 0]} maxBarSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Busy hours"
              note="Orders by the hour they came in, across the whole period"
              table={{ head: ['Hour', 'Orders', 'Revenue'], rows: hours.map((h) => [h.label, h.orders, money(h.revenue)]) }}
            >
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hours} margin={{ left: -24, right: 4 }}>
                    <CartesianGrid {...grid} />
                    <XAxis dataKey="label" {...axis} interval={1} />
                    <YAxis {...axis} allowDecimals={false} width={40} />
                    <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip />} />
                    <Bar isAnimationActive={false} dataKey="orders" name="Orders" fill={CAFE} radius={[4, 4, 0, 0]} maxBarSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <ChartCard
              className="lg:col-span-2"
              title="Best sellers"
              table={{ head: ['Item', 'Sold', 'Revenue'], rows: c.topItems.map((i) => [i.name, i.qty, money(i.revenue)]) }}
            >
              {c.topItems.length === 0 ? (
                <p className="text-sm text-mist/50">No orders served in this period.</p>
              ) : (
                <ul className="space-y-2.5">
                  {c.topItems.map((i) => (
                    <li key={i.name}>
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="truncate">{i.name}</span>
                        <span className="shrink-0 tabular-nums text-mist/70">
                          <span className="font-semibold text-cream">{i.qty}</span> sold · {money(i.revenue)}
                        </span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-white/5">
                        <div className="h-2 rounded-full" style={{ width: `${(i.qty / topMax) * 100}%`, background: CAFE }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </ChartCard>

            <div className="space-y-4">
              <ChartCard title="Where orders went">
                <SegmentedBar parts={c.destinations.map((d) => ({ name: PLACE[d.destination][0], value: d.orders, color: PLACE[d.destination][1] }))} />
                {c.afterGameOrders > 0 && <p className="mt-3 text-xs text-mist/50">{c.afterGameOrders} ordered to be ready when a game ended.</p>}
              </ChartCard>
              <ChartCard title="Slow movers" note="Items on the menu that sold least">
                <ul className="space-y-1.5 text-sm">
                  {c.slowItems.map((i) => (
                    <li key={i.name} className="flex justify-between gap-3">
                      <span className="truncate text-mist/75">{i.name}</span>
                      <span className="shrink-0 tabular-nums text-mist/55">{i.qty === 0 ? 'none sold' : `${i.qty} sold`}</span>
                    </li>
                  ))}
                </ul>
              </ChartCard>
            </div>
          </div>

          <p className="mt-4 text-xs text-mist/45">
            {c.customers} players ordered in this period, {c.repeatCustomers} of them more than once.
          </p>
        </>
      )}
    </main>
  )
}
