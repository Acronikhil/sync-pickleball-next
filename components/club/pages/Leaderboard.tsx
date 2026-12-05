'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import Link from 'next/link'
import { api, type LeaderboardBoard, type LeaderboardEntry, type LeaderboardPeriod, type LeaderboardView } from '@/lib/club/api'
import { useLiveEvents } from '@/lib/club/live'
import { Page, PageHeader } from '@/components/club/ui'
import { BallLoader, CountUp } from '@/components/club/motion'
import { DinkyFigure } from '@/components/dinky/DinkyFigure'
import { TierBadge } from '@/components/club/LevelCard'

const BOARDS: { id: LeaderboardBoard; label: string }[] = [
  { id: 'DINKS', label: 'Dinks earned' },
  { id: 'GAMES', label: 'Games played' },
]
const PERIODS: { id: LeaderboardPeriod; label: string }[] = [
  { id: 'MONTH', label: 'This month' },
  { id: 'ALL', label: 'All time' },
]

/** Gold, silver and bronze for the podium. */
const MEDAL = ['from-[#ffd23f] to-[#e2a200]', 'from-[#e8e8f3] to-[#a9a9bd]', 'from-[#f0a868] to-[#b8682c]']

function unit(board: LeaderboardBoard, value: number) {
  if (board === 'DINKS') return value === 1 ? 'Dink' : 'Dinks'
  return value === 1 ? 'game' : 'games'
}

/**
 * Who's top of the club: Dinks earned or games played, this month or all
 * time. Updates by itself when anyone earns Dinks or finishes a game.
 */
export function Leaderboard() {
  const [board, setBoard] = useState<LeaderboardBoard>('DINKS')
  const [period, setPeriod] = useState<LeaderboardPeriod>('MONTH')
  const queries = useQueryClient()
  const view = useQuery({
    queryKey: ['leaderboard', board, period],
    queryFn: () => api<LeaderboardView>(`/leaderboard?board=${board}&period=${period}`),
  })

  useLiveEvents('/me/stream', (event) => {
    if (event === 'leaderboard' || event === 'connected') queries.invalidateQueries({ queryKey: ['leaderboard'] })
  })

  const data = view.data
  const podium = data?.entries.slice(0, 3) ?? []
  const rest = data?.entries.slice(3) ?? []
  const meShown = data?.entries.some((e) => e.me) ?? false

  return (
    <Page>
      <PageHeader title="Leaderboard" note="Play more, climb higher. Spending your Dinks never costs you a place." />

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Board" className="flex rounded-full bg-white/5 p-1">
          {BOARDS.map((b) => (
            <button
              key={b.id}
              role="tab"
              aria-selected={board === b.id}
              onClick={() => setBoard(b.id)}
              className={`club-press rounded-full px-4 py-2 text-sm font-semibold transition ${board === b.id ? 'bg-lime text-night' : 'text-mist/70 hover:text-cream'}`}
            >
              {b.label}
            </button>
          ))}
        </div>
        <div role="tablist" aria-label="Period" className="flex rounded-full border border-white/10 p-1">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={period === p.id}
              onClick={() => setPeriod(p.id)}
              className={`club-press rounded-full px-4 py-1.5 text-sm font-semibold transition ${period === p.id ? 'bg-cream text-night' : 'text-mist/60 hover:text-cream'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {data && <span className="text-sm text-mist/50">{data.periodLabel}</span>}
      </div>

      {view.isPending && (
        <div className="mt-16">
          <BallLoader label="Loading the leaderboard" />
        </div>
      )}
      {view.isError && <p className="mt-10 text-coral">We couldn&apos;t load the leaderboard. Please try again in a moment.</p>}

      {data && data.entries.length === 0 && (
        <div className="mt-12 flex flex-col items-center text-center">
          <DinkyFigure pose="paddle" className="block w-28" />
          <p className="mt-4 font-display text-xl font-bold">
            {period === 'MONTH' ? 'Nobody on the board yet this month' : 'Nobody on the board yet'}
          </p>
          <p className="mt-1 text-mist/60">Play a game and you&apos;ll be the one to beat.</p>
          <Link href="/club/book" className="mt-5 rounded-full bg-lime px-5 py-2.5 text-sm font-bold text-night">
            Book a court
          </Link>
        </div>
      )}

      {podium.length > 0 && (
        <ol className="mx-auto mt-12 grid max-w-2xl grid-cols-3 items-end gap-3 sm:gap-5" aria-label="Top three">
          {[1, 0, 2].map((i) => {
            const e = podium[i]
            if (!e) return <li key={i} aria-hidden="true" />
            const heights = ['h-36 sm:h-44', 'h-28 sm:h-32', 'h-24 sm:h-28']
            return (
              <li key={i} className="club-rise flex flex-col items-center text-center" style={{ animationDelay: `${i * 90}ms` }}>
                {i === 0 && <DinkyFigure pose="excited" outfit="anniversary" className="mb-1 block w-16 sm:w-20" />}
                <p className={`max-w-full truncate font-semibold ${e.me ? 'text-lime' : 'text-cream'}`}>{e.me ? 'You' : e.name}</p>
                <TierBadge tier={e.tier} className="mb-1 mt-0.5" />
                <p className="text-sm text-mist/60">
                  <CountUp value={e.value} /> {unit(board, e.value)}
                </p>
                <div className={`mt-2 flex w-full items-start justify-center rounded-t-2xl bg-gradient-to-b ${MEDAL[i]} ${heights[i]} pt-3`}>
                  <span className="font-display text-3xl font-extrabold text-night/80">{e.rank}</span>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {rest.length > 0 && (
        <ol className="mx-auto mt-6 max-w-2xl divide-y divide-white/8 rounded-3xl border border-white/10 bg-white/[0.03]">
          {/* Names can repeat ("Asha R." twice), so rows are keyed by position. */}
          {rest.map((e, i) => (
            <Row key={i} entry={e} board={board} />
          ))}
        </ol>
      )}

      {data && (
        <div className="sticky bottom-20 z-10 mx-auto mt-6 max-w-2xl lg:bottom-6">
          <MyPlace view={data} meShown={meShown} />
        </div>
      )}
      <div className="h-24" />
    </Page>
  )
}

function Row({ entry, board }: { entry: LeaderboardEntry; board: LeaderboardBoard }) {
  return (
    <li className={`flex items-center gap-4 px-5 py-3.5 ${entry.me ? 'bg-lime/10' : ''}`}>
      <span className="w-7 text-right font-display font-bold text-mist/50">{entry.rank}</span>
      <span className={`min-w-0 flex-1 truncate font-semibold ${entry.me ? 'text-lime' : 'text-cream'}`}>{entry.me ? 'You' : entry.name}</span>
      <TierBadge tier={entry.tier} className="hidden shrink-0 sm:inline-flex" />
      <span className="font-semibold text-cream">
        {entry.value} <span className="text-sm font-normal text-mist/50">{unit(board, entry.value)}</span>
      </span>
    </li>
  )
}

/** Your own place, always in view. */
function MyPlace({ view, meShown }: { view: LeaderboardView; meShown: boolean }) {
  const { me, board, players } = view
  let line: string
  if (me.hidden) line = "You've chosen to stay off the board."
  else if (me.rank === null) line = board === 'DINKS' ? 'Earn your first Dinks to join the board.' : 'Play a game to join the board.'
  else if (me.rank === 1) line = `You're top of ${players} ${players === 1 ? 'player' : 'players'}. Keep it up!`
  else line = `You're number ${me.rank} of ${players}.`

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-lime/25 bg-night/90 px-5 py-3.5 shadow-xl shadow-black/40 backdrop-blur-lg">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lime/15 font-display font-extrabold text-lime">
        {me.rank ?? '·'}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-cream">{line}</p>
        {me.hidden ? (
          <Link href="/club/profile" className="text-xs text-lilac underline-offset-4 hover:underline">
            Show me on the leaderboard
          </Link>
        ) : (
          !meShown && me.rank !== null && <p className="text-xs text-mist/50">Only the top 20 are listed.</p>
        )}
      </div>
      <span className="shrink-0 font-semibold text-cream">
        {me.value} <span className="text-sm font-normal text-mist/50">{unit(board, me.value)}</span>
      </span>
    </div>
  )
}
