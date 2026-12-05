'use client'

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, type TrafficReport } from '@/lib/club/api'
import { ChartCard, ChartTooltip, RangePicker, SegmentedBar, StatTile } from '@/components/club/charts'
import { SERIES, SURFACE, axis, grid, shortDay } from '@/lib/club/chartTheme'
import { lastDays } from '@/lib/club/range'

const DEVICE_NAMES = { PHONE: 'Phones', TABLET: 'Tablets', COMPUTER: 'Computers' } as const
const DEVICE_COLORS = { PHONE: SERIES.violet, TABLET: SERIES.aqua, COMPUTER: SERIES.orange } as const
const VISITS = SERIES.violet
const VIEWS = SERIES.aqua

const n = (v: number) => v.toLocaleString('en-IN')

/** "3.4 a day on average", with one decimal place while the numbers are small. */
function perDay(visits: number, days: number) {
  const avg = visits / Math.max(1, days)
  return `${avg < 10 ? avg.toFixed(1) : n(Math.round(avg))} a day on average`
}

/** Days grouped so a long range stays readable: by day, by week, or by month. */
function group(days: TrafficReport['days']) {
  const size = days.length <= 31 ? 'day' : days.length <= 92 ? 'week' : 'month'
  if (size === 'day') return { size, rows: days.map((d) => ({ ...d, label: shortDay(d.day) })) }
  const out = new Map<string, { label: string; visits: number; views: number }>()
  for (const d of days) {
    const date = new Date(`${d.day}T12:00:00Z`)
    let key: string
    let label: string
    if (size === 'week') {
      const monday = new Date(date)
      monday.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
      key = monday.toISOString().slice(0, 10)
      label = `w/c ${shortDay(key)}`
    } else {
      key = d.day.slice(0, 7)
      label = date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' })
    }
    const g = out.get(key) ?? { label, visits: 0, views: 0 }
    g.visits += d.visits
    g.views += d.views
    out.set(key, g)
  }
  return { size, rows: [...out.values()] }
}

/**
 * Website traffic for the owner: visits and page views, top pages, where
 * people come from, campaigns, devices, and how that compares with sign-ups
 * and first games over the same dates. Counted without cookies (see
 * TrafficBeacon), so a visit is one browser on one day.
 */
export function AdminTraffic() {
  const [days, setDays] = useState(30)
  const [site, setSite] = useState<string>('')
  const range = lastDays(days)
  const q = useQuery({
    queryKey: ['traffic', range.query, site],
    queryFn: () => api<TrafficReport>(`/admin/insights/traffic?${range.query}${site ? `&site=${encodeURIComponent(site)}` : ''}`),
  })
  const t = q.data
  const g = t ? group(t.days) : null
  const per = g?.size === 'day' ? 'per day' : g?.size === 'week' ? 'per week' : 'per month'
  const maxSource = Math.max(1, ...(t?.sources.map((s) => s.visits) ?? [1]))

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Website traffic</h1>
          <p className="mt-1 text-sm text-mist/55">Counted without cookies or trackers. A visit is one person on one day.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {t && t.sites.length > 1 && (
            <select
              aria-label="Site"
              className="club-field club-select py-1.5 text-sm"
              value={site || t.site || ''}
              onChange={(e) => setSite(e.target.value)}
            >
              {t.sites.map((s) => (
                <option key={s.site} value={s.site}>{s.site}</option>
              ))}
            </select>
          )}
          <RangePicker days={days} onChange={setDays} />
        </div>
      </div>

      {q.isLoading && <p className="mt-6 text-mist/50">Counting visits…</p>}
      {q.isError && <p className="mt-6 text-coral">We couldn&apos;t load the traffic report. Please try again.</p>}

      {t && !t.site && (
        <div className="mt-10 rounded-3xl border border-white/10 bg-[#120c25] p-8 text-center">
          <p className="font-display text-lg font-bold">No visits counted yet</p>
          <p className="mt-1 text-sm text-mist/60">Visits show up here as soon as people open the website.</p>
        </div>
      )}

      {t && t.site && g && (
        <>
          <p className="mt-3 text-sm text-mist/50">Showing {t.site}</p>
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Visits" value={n(t.visits)} sub={perDay(t.visits, t.days.length)} />
            <StatTile label="Page views" value={n(t.views)} sub={t.visits ? `${(t.views / t.visits).toFixed(1)} pages a visit` : undefined} />
            <StatTile label="New sign-ups" value={n(t.funnel.signups)} sub="Sync Club members who joined" />
            <StatTile label="First games" value={n(t.funnel.firstGames)} sub="Members who played for the first time" />
          </div>

          <ChartCard
            className="mt-4"
            title={`Visits and page views ${per}`}
            legend={[['Visits', VISITS], ['Page views', VIEWS]]}
            table={{ head: ['', 'Visits', 'Page views'], rows: g.rows.map((r) => [r.label, n(r.visits), n(r.views)]) }}
          >
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={g.rows} margin={{ left: -8, right: 4 }}>
                  <CartesianGrid {...grid} />
                  <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={16} />
                  <YAxis {...axis} allowDecimals={false} width={40} />
                  <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip format={n} />} />
                  <Bar isAnimationActive={false} dataKey="visits" name="Visits" fill={VISITS} stroke={SURFACE} strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Line isAnimationActive={false} dataKey="views" name="Page views" stroke={VIEWS} strokeWidth={2} dot={{ r: 3, fill: VIEWS, stroke: SURFACE, strokeWidth: 2 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <ChartCard
              title="Where visits come from"
              note="Campaign links first, then the site they came from. Direct means typed in, a bookmark or an app."
              table={{ head: ['Source', 'Visits'], rows: t.sources.map((s) => [s.name, n(s.visits)]) }}
            >
              <ul className="space-y-2.5">
                {t.sources.map((s) => (
                  <li key={s.name} className="text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="truncate text-mist/80">{s.name}</span>
                      <span className="font-semibold tabular-nums">{n(s.visits)}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-white/5">
                      <div className="h-2 rounded-full" style={{ width: `${(s.visits / maxSource) * 100}%`, background: VISITS }} />
                    </div>
                  </li>
                ))}
              </ul>
            </ChartCard>

            <ChartCard title="Top pages" note="Most viewed pages, and how many visits included them">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-mist/50">
                  <tr>
                    <th className="py-1.5 font-semibold">Page</th>
                    <th className="py-1.5 text-right font-semibold">Views</th>
                    <th className="py-1.5 text-right font-semibold">Visits</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {t.pages.map((p) => (
                    <tr key={p.path}>
                      <td className="max-w-0 truncate py-2 text-mist/80" title={p.path}>{p.path === '/' ? 'Homepage' : p.path}</td>
                      <td className="py-2 text-right tabular-nums">{n(p.views)}</td>
                      <td className="py-2 text-right tabular-nums text-mist/60">{n(p.visits)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ChartCard>

            <ChartCard title="Devices" note="What visits were made on">
              <SegmentedBar
                format={n}
                parts={(['PHONE', 'COMPUTER', 'TABLET'] as const).map((d) => ({
                  name: DEVICE_NAMES[d],
                  value: t.devices.find((x) => x.name === d)?.visits ?? 0,
                  color: DEVICE_COLORS[d],
                }))}
              />
            </ChartCard>

            <ChartCard
              title="From visit to game"
              note="The same dates side by side. Visits aren't linked to accounts, so this isn't one person's path."
              table={{
                head: ['', 'People'],
                rows: [['Visits', n(t.funnel.visits)], ['New sign-ups', n(t.funnel.signups)], ['First games', n(t.funnel.firstGames)], ['Played twice or more', n(t.funnel.cameBack)]],
              }}
            >
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={[
                      { name: 'Visits', value: t.funnel.visits },
                      { name: 'New sign-ups', value: t.funnel.signups },
                      { name: 'First games', value: t.funnel.firstGames },
                      { name: 'Played twice+', value: t.funnel.cameBack },
                    ]}
                    margin={{ left: 8, right: 16 }}
                  >
                    <CartesianGrid {...grid} horizontal={false} vertical />
                    <XAxis type="number" {...axis} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" {...axis} width={96} />
                    <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip format={n} />} />
                    <Bar isAnimationActive={false} dataKey="value" name="People" fill={VISITS} radius={[0, 4, 4, 0]} maxBarSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {t.campaigns.length > 0 && (
            <ChartCard className="mt-4" title="Campaigns" note="Links tagged with utm_source, utm_medium and utm_campaign">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-mist/50">
                  <tr>
                    <th className="py-1.5 font-semibold">Campaign</th>
                    <th className="py-1.5 font-semibold">Source</th>
                    <th className="py-1.5 font-semibold">Medium</th>
                    <th className="py-1.5 text-right font-semibold">Visits</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {t.campaigns.map((c, i) => (
                    <tr key={i}>
                      <td className="py-2">{c.campaign ?? 'Not named'}</td>
                      <td className="py-2 text-mist/70">{c.source ?? '·'}</td>
                      <td className="py-2 text-mist/70">{c.medium ?? '·'}</td>
                      <td className="py-2 text-right tabular-nums">{n(c.visits)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ChartCard>
          )}
          <div className="h-16" />
        </>
      )}
    </main>
  )
}
