'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { api, type HappyHour } from '@/lib/club/api'
import { clock } from '@/lib/club/time'

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** "Every day", "Mon to Fri", "Sat and Sun", "Mon, Wed, Fri". */
export function daysText(days: number) {
  const on = DAY_NAMES.map((_, i) => (days & (1 << i)) !== 0)
  if (on.every(Boolean)) return 'Every day'
  if (on.slice(0, 5).every(Boolean) && !on[5] && !on[6]) return 'Mon to Fri'
  if (!on.slice(0, 5).some(Boolean) && on[5] && on[6]) return 'Sat and Sun'
  return DAY_NAMES.filter((_, i) => on[i]).join(', ')
}

/** Today's happy hours on the member home: cheaper courts or extra Dinks at quiet times. */
export function HappyHourCard() {
  const q = useQuery({ queryKey: ['happy-hours'], queryFn: () => api<HappyHour[]>('/public/happy-hours') })
  const todayBit = 1 << ((new Date().getDay() + 6) % 7)
  const list = (q.data ?? []).filter((h) => (h.days & todayBit) !== 0)
  if (list.length === 0) return null
  return (
    <Link href="/club/book" className="club-rise block rounded-3xl border border-lime/30 bg-gradient-to-br from-lime/[0.12] to-transparent p-5 transition hover:border-lime/60 lg:col-span-2">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-lime">Happy hour today</p>
      <ul className="mt-2 space-y-1">
        {list.map((h) => (
          <li key={h.id} className="font-display text-lg font-bold">
            {clock(h.start)} to {clock(h.end)}: <span className="text-lime">{h.offer}</span>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-sm text-mist/65">Book a court in those hours and it&apos;s yours. →</p>
    </Link>
  )
}
