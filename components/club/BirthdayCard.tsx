'use client'

import Link from 'next/link'
import type { Chips, Me } from '@/lib/club/api'
import { todayIso } from '@/lib/club/time'
import { DinkyFigure } from '@/components/dinky/DinkyFigure'

/** Days the card stays up after the birthday (the same week the treat can still arrive). */
const WEEK = 6

/** This year's birthday as YYYY-MM-DD. 29 February is the 28th in other years. */
function birthdayThisYear(birthday: string, year: number) {
  const md = birthday.slice(5)
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  return `${year}-${md === '02-29' && !leap ? '02-28' : md}`
}

function daysBetween(fromIso: string, toIso: string) {
  return Math.round((Date.parse(`${toIso}T12:00:00Z`) - Date.parse(`${fromIso}T12:00:00Z`)) / 86_400_000)
}

/**
 * A birthday card on the club home page for the birthday week, with Dinky in
 * a party hat. Says whether the birthday Dinks have arrived, or what it takes
 * (one game with us) if they can't yet.
 */
export function BirthdayCard({ me, chips, played }: { me: Me; chips?: Chips; played: number }) {
  if (!me.birthday) return null
  const today = todayIso()
  const year = Number(today.slice(0, 4))
  // The birthday this week, which may have been last year if it's early January.
  const day = [birthdayThisYear(me.birthday, year), birthdayThisYear(me.birthday, year - 1)].find((d) => {
    const since = daysBetween(d, today)
    return since >= 0 && since <= WEEK
  })
  if (!day) return null

  const since = daysBetween(day, today)
  const treat = chips?.history.find((r) => r.reason === 'BIRTHDAY' && r.createdAt.slice(0, 4) === day.slice(0, 4))
  const first = me.name?.split(' ')[0] ?? 'you'

  return (
    <section className="club-rise relative mt-6 flex items-center gap-4 overflow-hidden rounded-3xl border border-lime/30 bg-gradient-to-r from-lime/15 via-court/30 to-plum/40 p-5 lg:p-6">
      <DinkyFigure pose="party" outfit="party" className="block w-20 shrink-0 lg:w-24" />
      <div className="min-w-0">
        <p className="font-display text-xl font-extrabold lg:text-2xl">
          {since === 0 ? `Happy birthday, ${first}!` : `Happy belated birthday, ${first}!`} <span aria-hidden>🎂</span>
        </p>
        <p className="mt-1 text-mist/80">
          {treat
            ? `${treat.delta} Dinks are in your account, from all of us at Sync. Treat yourself to a game or something from the café.`
            : played > 0
              ? 'Your birthday Dinks are on their way. They land within the hour.'
              : 'Play your first game with us this week and your birthday Dinks are yours too.'}
        </p>
        {!treat && played === 0 && (
          <Link href="/club/book" className="mt-3 inline-block rounded-full bg-lime px-4 py-2 text-sm font-bold text-night">
            Book a court
          </Link>
        )}
      </div>
    </section>
  )
}
