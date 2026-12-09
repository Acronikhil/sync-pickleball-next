'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { api, type Booking, type ChipRow, type Chips, type Me } from '@/lib/club/api'
import { useAuth } from '@/lib/club/auth'
import { ReferralCard } from '@/components/club/ReferralCard'
import { BirthdayCard } from '@/components/club/BirthdayCard'
import { LevelCard } from '@/components/club/LevelCard'
import { ChallengesCard } from '@/components/club/ChallengesCard'
import { AppCard } from '@/components/club/AppCard'
import { HappyHourCard } from '@/components/club/HappyHourCard'
import { FeedbackCard } from '@/components/club/FeedbackCard'
import { WaitlistCard } from '@/components/club/WaitlistCard'
import { OpenGamesNudge } from '@/components/club/OpenGamesNudge'
import { PageHeader } from '@/components/club/ui'
import { DinkyMascot } from '@/components/dinky/DinkyMascot'
import { CountUp } from '@/components/club/motion'
import { dayOf, timeOf } from '@/lib/club/time'

const REASONS: Record<string, string> = {
  WELCOME: 'Welcome bonus',
  BOOKING: 'Game played',
  REFERRAL: 'Friend bonus',
  BIRTHDAY: 'Birthday treat',
  STREAK: 'Weeks-in-a-row reward',
  CHALLENGE: 'Challenge done',
  WINBACK: 'We miss you gift',
  GIFT: 'Gift card',
  EVENT: 'Event',
  CAFE: 'Café order',
  REDEEM: 'Spent',
  ADJUST: 'From the club',
  EXPIRE: 'Expired',
  REVERSAL: 'Given back',
}

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })

/** Running balance over time, for the chart. */
function balanceSeries(history: ChipRow[]) {
  let total = 0
  return [...history].reverse().map((row) => {
    total += row.delta
    return { date: day(row.createdAt), chips: total }
  })
}

function greeting() {
  const h = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }))
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export function HomePage() {
  const { me } = useAuth()
  const router = useRouter()
  // Admins start on the dashboard and staff on their own screen when they open
  // the club. The member home is still there for them once they've arrived.
  const start = me?.role === 'ADMIN' ? '/club/admin'
    : me?.role === 'STAFF' ? ((me.areas ?? []).includes('DESK') ? '/club/desk' : '/club/desk/kitchen') : null
  const toDashboard = start !== null && typeof window !== 'undefined' && !sessionStorage.getItem('club-arrived')
  useEffect(() => {
    if (toDashboard && start) router.replace(start)
  }, [toDashboard, start, router])
  if (!me || toDashboard) return null
  return <Home me={me} />
}

/** A player's home: Dinks, the next game, inviting friends and Dink history. */
export function Home({ me }: { me: Me }) {
  const chips = useQuery({ queryKey: ['chips'], queryFn: () => api<Chips>('/me/chips') })
  const bookings = useQuery({ queryKey: ['bookings'], queryFn: () => api<Booking[]>('/me/bookings') })
  const next = bookings.data
    ?.filter((b) => b.status === 'CONFIRMED' && new Date(b.endsAt).getTime() > Date.now())
    .at(-1)
  const played = bookings.data?.filter((b) => b.status === 'PLAYED').length ?? 0

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="flex items-center gap-4">
        <DinkyMascot tagBelow tagInline className="w-16 shrink-0 lg:w-20" />
        <PageHeader
          title={`${greeting()}, ${me.name?.split(' ')[0] ?? 'there'}`}
          note={played === 0 ? 'Your first game earns your welcome Dinks. See you on court!' : `${played} ${played === 1 ? 'game' : 'games'} played with us so far.`}
        >
          <Link href="/club/profile" className="text-sm text-lilac underline-offset-4 hover:underline">
            Your details
          </Link>
        </PageHeader>
      </div>

      <BirthdayCard me={me} chips={chips.data} played={played} />

      {!me.profileComplete && (
        <Link href="/club/profile" className="mt-6 block rounded-2xl border border-lime/30 bg-lime/10 px-4 py-3 text-sm text-lime">
          Add your mobile number and birthday to book courts and order from the café. <span className="font-semibold">Finish now →</span>
        </Link>
      )}

      <div className="club-stagger mt-6 grid gap-5 lg:grid-cols-3">
        {/* Balance */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-court via-[#5537a8] to-plum p-6 lg:col-span-2 lg:p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-lime/20 blur-3xl" />
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-mist/80">Dinks</p>
          <p className="mt-2 font-display text-6xl font-extrabold tracking-tight text-lime lg:text-7xl" aria-live="polite">
            {chips.data ? <CountUp value={chips.data.balance} duration={900} /> : '…'}
          </p>
          <p className="mt-1 text-sm text-mist/80">1 Dink = ₹1 on your next game or at the café</p>
          {chips.data && chips.data.expiringIn30Days > 0 && (
            <p className="mt-4 inline-block rounded-lg bg-night/40 px-3 py-1.5 text-xs text-coral">
              {chips.data.expiringIn30Days} Dinks expire in the next 30 days. Use them soon!
            </p>
          )}
          {chips.data && chips.data.history.length > 1 && (
            <div className="mt-5 h-24 lg:h-32">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={balanceSeries(chips.data.history)}>
                  <defs>
                    <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d8f65a" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#d8f65a" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" hide />
                  <Tooltip contentStyle={{ background: '#17102e', border: 'none', borderRadius: 12 }} />
                  <Area type="monotone" dataKey="chips" name="Dinks" stroke="#d8f65a" strokeWidth={2} fill="url(#fill)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Next game, or a nudge to book */}
        {next ? (
          <Link href="/club/games" className="flex flex-col justify-between rounded-3xl border border-lime/30 bg-lime/[0.06] p-6 transition hover:border-lime/60">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-lime">Your next game</p>
              <p className="mt-2 font-display text-2xl font-bold">{dayOf(next.startsAt)}</p>
              <p className="font-display text-xl text-mist/85">{timeOf(next.startsAt)} to {timeOf(next.endsAt)}</p>
            </div>
            <p className="mt-4 text-sm text-mist/65">{next.courtName ?? 'Partner booking'} · earns {next.chipsToEarn} Dinks</p>
          </Link>
        ) : (
          <Link href="/club/book" className="group flex flex-col justify-between rounded-3xl bg-lime p-6 text-night transition hover:-translate-y-0.5">
            <p className="font-display text-2xl font-extrabold">Book a court</p>
            <p className="mt-8 flex items-center justify-between text-sm font-semibold">
              Every game earns Dinks
              <span className="text-2xl transition group-hover:translate-x-1" aria-hidden>→</span>
            </p>
          </Link>
        )}
      </div>

      <div className="club-stagger mt-5 grid gap-5 lg:grid-cols-2">
        <WaitlistCard />
        <FeedbackCard />
        <HappyHourCard />
        <OpenGamesNudge />
        <AppCard />
        <ChallengesCard />
        <LevelCard />
        <ReferralCard />

        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
          <h2 className="font-display text-lg font-bold">Dink history</h2>
          {chips.isLoading && <p className="mt-4 text-mist/60">Loading…</p>}
          {chips.data?.history.length === 0 && <p className="mt-3 text-sm text-mist/55">No Dinks yet. Play a game and they'll start rolling in.</p>}
          <ul className="mt-2 max-h-96 divide-y divide-white/5 overflow-y-auto">
            {chips.data?.history.map((row) => (
              <li key={row.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-semibold">{REASONS[row.reason] ?? row.reason}</p>
                  <p className="text-xs text-mist/50">
                    {day(row.createdAt)}
                    {row.expiresAt && ` · expires ${day(row.expiresAt)}`}
                    {row.note && row.reason === 'ADJUST' && ` · ${row.note}`}
                  </p>
                </div>
                <span className={`font-display font-bold ${row.delta > 0 ? 'text-lime' : 'text-mist/60'}`}>
                  {row.delta > 0 ? '+' : ''}
                  {row.delta}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  )
}
