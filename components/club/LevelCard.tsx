'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { TIER_NAMES, api, type Level, type Tier } from '@/lib/club/api'

const TIER_LOOK: Record<Tier, string> = {
  ROOKIE: 'border-white/20 bg-white/[0.06] text-mist/80',
  RALLY: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300',
  PRO: 'border-lilac/50 bg-lilac/15 text-lilac',
  CHAMPION: 'border-[#ffd23f]/50 bg-[#ffd23f]/15 text-[#ffd23f]',
}

/** A small tier badge: "Pro", in the tier's colour. */
export function TierBadge({ tier, className = '' }: { tier: Tier; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${TIER_LOOK[tier]} ${className}`}>
      {TIER_NAMES[tier]}
    </span>
  )
}

const bonus = (m: number) => (m > 1 ? `${Math.round((m - 1) * 100)}% more Dinks per game` : 'standard Dinks per game')

/**
 * The player's tier and weekly streak on the club home page: where they are,
 * how many games to the next tier, and how close the next streak reward is.
 */
export function LevelCard() {
  const q = useQuery({ queryKey: ['level'], queryFn: () => api<Level>('/me/level') })
  const l = q.data
  if (!l) return null

  const target = l.gamesToNext === null ? l.games : l.games + l.gamesToNext
  const progress = l.gamesToNext === null ? 1 : Math.min(1, l.games / Math.max(1, target))
  // Four dots for the current run to a reward: lit for each week played (all four right after a reward).
  const lit = l.streakWeeks > 0 && l.streakWeeks % 4 === 0 ? 4 : l.streakWeeks % 4

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Your level</h2>
        <TierBadge tier={l.tier} className="text-[11px]" />
      </div>
      <p className="mt-1 text-sm text-mist/65">
        {l.games} {l.games === 1 ? 'game' : 'games'} in the last {l.windowDays} days · {bonus(l.multiplier)}
      </p>
      <div className="mt-3 h-2 rounded-full bg-white/5" role="progressbar" aria-valuemin={0} aria-valuemax={target} aria-valuenow={l.games}
        aria-label={l.nextTier ? `${l.games} of ${target} games for ${TIER_NAMES[l.nextTier]}` : 'Top tier'}>
        <div className="h-2 rounded-full bg-lime" style={{ width: `${progress * 100}%` }} />
      </div>
      <p className="mt-2 text-sm text-mist/75">
        {l.nextTier && l.gamesToNext !== null && l.nextMultiplier !== null
          ? `${l.gamesToNext} more ${l.gamesToNext === 1 ? 'game' : 'games'} for ${TIER_NAMES[l.nextTier]}: ${bonus(l.nextMultiplier)}.`
          : "You're a Champion. Keep playing to stay at the top."}
      </p>

      <div className="mt-5 border-t border-white/8 pt-4">
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold">
            <span aria-hidden>🔥</span> {l.streakWeeks} {l.streakWeeks === 1 ? 'week' : 'weeks'} in a row
          </p>
          <span className="text-xs text-mist/55">+{l.streakChips} Dinks every 4 weeks</span>
        </div>
        <div className="mt-2 flex gap-1.5" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-2 flex-1 rounded-full ${i < lit ? 'bg-lime' : 'bg-white/10'}`} />
          ))}
        </div>
        <p className="mt-2 text-sm text-mist/70">
          {l.playedThisWeek
            ? `This week counts. ${l.weeksToReward} more ${l.weeksToReward === 1 ? 'week' : 'weeks'} for your next ${l.streakChips} Dinks.`
            : l.streakWeeks > 0
              ? `Play this week to keep it going. ${l.weeksToReward} ${l.weeksToReward === 1 ? 'week' : 'weeks'} to your next ${l.streakChips} Dinks.`
              : `Play one game a week for 4 weeks and get ${l.streakChips} Dinks.`}
          {!l.playedThisWeek && (
            <>
              {' '}
              <Link href="/club/book" className="font-semibold text-lime underline-offset-4 hover:underline">Book a court</Link>
            </>
          )}
        </p>
      </div>
    </section>
  )
}
