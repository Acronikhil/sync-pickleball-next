'use client'

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, type Overview } from '@/lib/club/api'
import { ChartCard, ChartTooltip, RangePicker, SegmentedBar, StatTile } from '@/components/club/charts'
import { CAFE, CHANNEL_COLORS, CHANNEL_NAMES, COURTS, SERIES, SURFACE, axis, grid, money, moneyShort } from '@/lib/club/chartTheme'
import { bucket } from '@/lib/club/buckets'
import { lastDays } from '@/lib/club/range'
import { BusinessPanel } from '@/components/club/BusinessPanel'
import { PulsePanel } from '@/components/club/PulsePanel'

const CHIP_REASONS: Record<string, string> = {
  WELCOME: 'Welcome bonus', BOOKING: 'Games played', REFERRAL: 'Referrals', BIRTHDAY: 'Birthdays', STREAK: 'Weekly streaks', CHALLENGE: 'Challenges', WINBACK: 'Win-back gifts', GIFT: 'Gift cards',
  EVENT: 'Events', CAFE: 'Café orders', ADJUST: 'Added by the club',
}

/** The owner's dashboard: profit and loss, how full the courts are, games, players, Dinks and birthdays coming up. */
export function AdminOverview() {
  const [days, setDays] = useState(30)
  const range = lastDays(days)
  const q = useQuery({ queryKey: ['overview', range.query], queryFn: () => api<Overview>(`/admin/insights/overview?${range.query}`) })
  const o = q.data
  const b = o ? bucket(o.days) : null
  const per = b?.size === 'day' ? 'per day' : b?.size === 'week' ? 'per week' : 'per month'

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Overview</h1>
      <div className="mt-6">
        <PulsePanel />
      </div>
      {q.isLoading && <p className="mt-6 text-mist/50">Adding things up…</p>}
      <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-8">
        <h2 className="font-display text-lg font-bold">Money</h2>
        <RangePicker days={days} onChange={setDays} />
      </div>
      <BusinessPanel query={range.query} />
      {o && b && (
        <>
          <h2 className="mt-10 font-display text-lg font-bold">Players and games</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Games played" value={o.games.toLocaleString('en-IN')} sub={`${money(o.courtRevenue)} in court fees`} />
            <StatTile label="Café orders" value={o.cafeOrders.toLocaleString('en-IN')} sub={`${money(o.cafeRevenue)} in café sales`} />
            <StatTile label="Active players" value={String(o.players.active)} sub={`${o.players.repeat} came back more than once`} />
            <StatTile label="New sign-ups" value={String(o.players.newInRange)} sub={`${o.players.total} members in all`} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <ChartCard
              className="lg:col-span-2"
              title={`Revenue ${per}`}
              note="Full price of games played (all channels) and café orders served"
              legend={[['Courts', COURTS], ['Café', CAFE]]}
              table={{ head: ['', 'Courts', 'Café', 'Total'], rows: b.rows.map((r) => [r.label, money(r.courtRevenue), money(r.cafeRevenue), money(r.courtRevenue + r.cafeRevenue)]) }}
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={b.rows} margin={{ left: -8, right: 4 }}>
                    <CartesianGrid {...grid} />
                    <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={16} />
                    <YAxis {...axis} tickFormatter={moneyShort} width={52} />
                    <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip format={money} />} />
                    <Bar isAnimationActive={false} dataKey="courtRevenue" name="Courts" stackId="r" fill={COURTS} stroke={SURFACE} strokeWidth={2} maxBarSize={28} />
                    <Bar isAnimationActive={false} dataKey="cafeRevenue" name="Café" stackId="r" fill={CAFE} stroke={SURFACE} strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Games by channel"
              note="Where played games were booked"
              table={{ head: ['Channel', 'Played', 'Coming up', 'Missed', 'Cancelled', 'Revenue'], rows: o.channels.map((c) => [CHANNEL_NAMES[c.source], c.played, c.upcoming, c.noShows, c.cancelled, money(c.revenue)]) }}
            >
              <ul className="space-y-3">
                {o.channels.map((c) => {
                  const max = Math.max(1, ...o.channels.map((x) => x.played))
                  return (
                    <li key={c.source}>
                      <div className="flex justify-between text-sm">
                        <span className="text-mist/75">{CHANNEL_NAMES[c.source]}</span>
                        <span className="font-semibold tabular-nums">{c.played}</span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-white/5">
                        <div className="h-2 rounded-full" style={{ width: `${(c.played / max) * 100}%`, background: CHANNEL_COLORS[c.source] }} />
                      </div>
                      {(c.noShows > 0 || c.upcoming > 0) && (
                        <p className="mt-0.5 text-[11px] text-mist/45">
                          {c.upcoming > 0 && `${c.upcoming} coming up`}
                          {c.upcoming > 0 && c.noShows > 0 && ' · '}
                          {c.noShows > 0 && `${c.noShows} missed`}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ul>
            </ChartCard>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <ChartCard
              title={`Games ${per}`}
              table={{ head: ['', 'Games', 'Sign-ups'], rows: b.rows.map((r) => [r.label, r.games, r.signups]) }}
            >
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={b.rows} margin={{ left: -8, right: 4 }}>
                    <CartesianGrid {...grid} />
                    <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={16} />
                    <YAxis {...axis} allowDecimals={false} width={40} />
                    <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip />} />
                    <Bar isAnimationActive={false} dataKey="games" name="Games" fill={COURTS} radius={[4, 4, 0, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Players who played" note="Coming back is what keeps the courts full">
              <SegmentedBar parts={[
                { name: 'More than once', value: o.players.repeat, color: SERIES.violet },
                { name: 'Once', value: o.players.playedOnce, color: SERIES.aqua },
              ]} />
              <p className="mt-4 text-sm text-mist/60">
                {o.players.repeat + o.players.playedOnce === 0
                  ? 'No games played in this period yet.'
                  : `${Math.round((o.players.repeat / (o.players.repeat + o.players.playedOnce)) * 100)}% of players with an account came back.`}
              </p>
            </ChartCard>

            <ChartCard
              title="Dinks"
              note="1 Dink is worth ₹1"
              table={{ head: ['Earned from', 'Dinks'], rows: Object.entries(o.chips.issuedBy).map(([k, v]) => [CHIP_REASONS[k] ?? k, v]) }}
            >
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-xs text-mist/50">Given out</dt><dd className="font-display text-xl font-bold tabular-nums">{o.chips.issued.toLocaleString('en-IN')}</dd></div>
                <div><dt className="text-xs text-mist/50">Used</dt><dd className="font-display text-xl font-bold tabular-nums">{o.chips.redeemed.toLocaleString('en-IN')}</dd></div>
                <div><dt className="text-xs text-mist/50">Expired</dt><dd className="font-display text-xl font-bold tabular-nums">{o.chips.expired.toLocaleString('en-IN')}</dd></div>
                <div><dt className="text-xs text-mist/50">Held by players now</dt><dd className="font-display text-xl font-bold tabular-nums">{o.chips.outstanding.toLocaleString('en-IN')}</dd></div>
              </dl>
            </ChartCard>
          </div>

          <section className="mt-4 rounded-3xl border border-white/10 bg-[#120c25] p-5">
            <h2 className="font-display text-base font-bold">Birthdays in the next two weeks</h2>
            {o.birthdays.length === 0 ? (
              <p className="mt-2 text-sm text-mist/50">None coming up.</p>
            ) : (
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {o.birthdays.map((p) => (
                  <li key={p.id} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2 text-sm">
                    <span>
                      <span className="font-semibold">{p.name ?? 'No name yet'}</span>
                      <span className="block text-xs text-mist/50">{p.phone}</span>
                    </span>
                    <span className="text-right">
                      <span className={`block text-xs font-semibold ${p.inDays === 0 ? 'text-lime' : 'text-mist/60'}`}>
                        {p.inDays === 0 ? 'Today 🎂' : p.inDays === 1 ? 'Tomorrow' : `In ${p.inDays} days`}
                      </span>
                      {p.treatGiven && <span className="block text-[11px] text-mist/50">Birthday Dinks sent</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  )
}
