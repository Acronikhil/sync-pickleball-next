'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { api, type OpenGame } from '@/lib/club/api'
import { timeOf } from '@/lib/club/time'

/** On the member home: open games in the next two days that need players. */
export function OpenGamesNudge() {
  const q = useQuery({ queryKey: ['open-games'], queryFn: () => api<OpenGame[]>('/me/open-games') })
  const soon = (q.data ?? []).filter((g) => !g.mine && g.status === 'OPEN' && new Date(g.startsAt).getTime() < Date.now() + 48 * 3600_000)
  if (soon.length === 0) return null
  const next = soon[0]
  return (
    <Link href="/club/open-games" className="club-rise block rounded-3xl border border-lilac/30 bg-gradient-to-br from-lilac/[0.12] to-transparent p-5 transition hover:border-lilac/60 lg:col-span-2">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-lilac">Players needed</p>
      <p className="mt-1 font-display text-lg font-bold">
        {soon.length === 1 ? 'A game' : `${soon.length} games`} looking for players, next at {timeOf(next.startsAt)}
      </p>
      <p className="mt-0.5 text-sm text-mist/65">Jump in and meet new players. →</p>
    </Link>
  )
}
