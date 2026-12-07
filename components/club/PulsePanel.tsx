'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { api, type Pulse } from '@/lib/club/api'
import { CountUp } from '@/components/club/motion'
import { TierBadge } from '@/components/club/LevelCard'

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0)

function Tile({ label, children, sub, bar, href, tone = 'cream' }: {
  label: string
  children: ReactNode
  sub?: ReactNode
  /** 0 to 100: a filling bar under the number. */
  bar?: number
  href?: string
  tone?: 'cream' | 'lime' | 'amber'
}) {
  const body = (
    <>
      <p className="text-xs text-mist/55">{label}</p>
      <p className={`mt-1 font-display text-2xl font-extrabold tabular-nums ${tone === 'lime' ? 'text-lime' : tone === 'amber' ? 'text-amber-200' : 'text-cream'}`}>
        {children}
      </p>
      {bar !== undefined && (
        <div className="mt-2 h-1.5 rounded-full bg-white/[0.07]" aria-hidden>
          <div className="club-grow h-1.5 rounded-full bg-lime" style={{ width: `${Math.min(100, bar)}%` }} />
        </div>
      )}
      {sub && <p className="mt-1.5 text-xs text-mist/50">{sub}</p>}
    </>
  )
  const box = 'club-rise block rounded-2xl border border-white/10 bg-[#120c25] p-4 transition-colors'
  return href ? (
    <Link href={href} className={`${box} hover:border-lime/40`}>{body}</Link>
  ) : (
    <div className={box}>{body}</div>
  )
}

/**
 * The top of the owner's dashboard, live: today so far, the week ahead, the
 * members, what the club owes in Dinks and pack games, and this month's
 * regulars. Refreshes every minute.
 */
export function PulsePanel() {
  const q = useQuery({ queryKey: ['pulse'], queryFn: () => api<Pulse>('/admin/insights/pulse'), refetchInterval: 60_000 })
  const p = q.data
  if (!p) return q.isLoading ? <p className="mt-6 text-mist/50">Looking at today…</p> : null
  const t = p.today
  const w = p.week

  return (
    <div className="space-y-8">
      <section>
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          Today
          <span className="flex items-center gap-1.5 rounded-full bg-lime/10 px-2 py-0.5 text-[11px] font-semibold text-lime">
            <span className="size-1.5 animate-pulse rounded-full bg-lime" aria-hidden /> Live
          </span>
        </h2>
        <div className="club-stagger mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Tile label="Courts booked" bar={pct(t.bookedHours, t.openHours)} sub={`${t.bookedHours} of ${t.openHours} court-hours`}>
            <CountUp value={pct(t.bookedHours, t.openHours)} />%
          </Tile>
          <Tile label="Money in so far" tone="lime" sub="Games played, café served, packs sold">
            ₹<CountUp value={t.moneyIn} />
          </Tile>
          <Tile label="Games" sub={`${t.played} played so far`} href="/club/desk">
            <CountUp value={t.games} />
          </Tile>
          <Tile label="Café right now" tone={t.cafeOpen > 0 ? 'amber' : 'cream'} sub={`${t.cafeOrders} orders today`} href="/club/desk/kitchen">
            <CountUp value={t.cafeOpen} /> <span className="text-sm font-semibold text-mist/60">open</span>
          </Tile>
          {t.newEnquiries > 0 ? (
            <Tile label="Group enquiries" tone="amber" sub="New, waiting for a call" href="/club/admin/groups">
              <CountUp value={t.newEnquiries} />
            </Tile>
          ) : (
            <Tile label="New members" sub={t.eventsToday ? `${t.eventsToday} event${t.eventsToday === 1 ? '' : 's'} today` : 'No events today'}>
              <CountUp value={t.newMembers} />
            </Tile>
          )}
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-lg font-bold">Next 7 days</h2>
          <div className="club-stagger mt-3 grid grid-cols-3 gap-3">
            <Tile label="Courts booked" bar={pct(w.bookedHours, w.openHours)} sub={`${w.bookedHours} of ${w.openHours} hrs`}>
              <CountUp value={pct(w.bookedHours, w.openHours)} />%
            </Tile>
            <Tile label="Events" bar={pct(w.eventTaken, w.eventSpots)} sub={w.events ? `${w.eventTaken} of ${w.eventSpots} spots, ${w.events} event${w.events === 1 ? '' : 's'}` : 'None planned'} href="/club/desk/events">
              <CountUp value={w.eventTaken} />
            </Tile>
            <Tile label="Coaching" bar={pct(w.lessonTaken, w.lessonSpots)} sub={w.lessons ? `${w.lessonTaken} of ${w.lessonSpots} spots booked` : 'No sessions yet'} href="/club/admin/packs">
              <CountUp value={w.lessons} />
            </Tile>
          </div>
        </div>
        <div>
          <h2 className="font-display text-lg font-bold">Members</h2>
          <div className="club-stagger mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Tile label="All members"><CountUp value={p.members.total} /></Tile>
            <Tile label="Played this month" tone="lime" sub={`${pct(p.members.active, p.members.total)}% of members`}>
              <CountUp value={p.members.active} />
            </Tile>
            <Tile label="Not back in 30 days" tone={p.members.lapsed > 0 ? 'amber' : 'cream'} sub="Win them back with Dinks" href="/club/admin/offers">
              <CountUp value={p.members.lapsed} />
            </Tile>
            <Tile label="Never played" sub="Signed up, no game yet" href="/club/admin/campaigns">
              <CountUp value={p.members.neverPlayed} />
            </Tile>
          </div>
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h2 className="font-display text-lg font-bold">What the club owes</h2>
          <p className="text-xs text-mist/50">Prepaid value members can still use</p>
          <div className="club-stagger mt-3 grid grid-cols-2 gap-3">
            <Tile label="Unspent Dinks" sub={<>Worth ₹{p.owed.dinksRupees.toLocaleString('en-IN')} · {p.owed.expiring30.toLocaleString('en-IN')} expire in 30 days</>}>
              <CountUp value={p.owed.dinks} />
            </Tile>
            <Tile label="Pack games to play" sub={<>{p.owed.packsActive} packs on · {p.owed.packSales30} sold this month (₹{p.owed.packRevenue30.toLocaleString('en-IN')})</>} href="/club/admin/packs">
              <CountUp value={p.owed.packGames} />
            </Tile>
          </div>
        </div>
        <div>
          <h2 className="font-display text-lg font-bold">Regulars this month</h2>
          <p className="text-xs text-mist/50">Most games played, worth a thank you</p>
          {p.regulars.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-white/10 bg-[#120c25] p-4 text-sm text-mist/55">No games played yet this month.</p>
          ) : (
            <ol className="club-stagger mt-3 divide-y divide-white/8 rounded-2xl border border-white/10 bg-[#120c25]">
              {p.regulars.map((r, i) => (
                <li key={i} className="club-rise flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className={`grid size-7 shrink-0 place-items-center rounded-full font-display text-xs font-bold ${i === 0 ? 'bg-lime text-night' : 'bg-white/[0.07] text-mist/70'}`}>{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold text-cream">{r.name ?? 'Member'}</span>
                  <TierBadge tier={r.tier} />
                  <span className="w-16 shrink-0 text-right tabular-nums text-mist/70">{r.games} {r.games === 1 ? 'game' : 'games'}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </div>
  )
}
