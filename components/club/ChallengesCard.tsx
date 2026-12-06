'use client'

import { useQuery } from '@tanstack/react-query'
import { api, countOf, type Challenge } from '@/lib/club/api'

const dayName = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** When a challenge ends, in words: "Ends today", "3 days left", "Ends 31 Dec". */
function endsIn(c: Challenge) {
  const days = Math.round((Date.parse(`${c.endsOn}T00:00:00Z`) - Date.parse(`${new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })}T00:00:00Z`)) / 86_400_000)
  if (days <= 0) return 'Ends today'
  if (days === 1) return 'Ends tomorrow'
  if (days <= 7) return `${days} days left`
  return `Ends ${dayName(c.endsOn)}`
}

/**
 * The challenges on now (and coming up) on the club home page, with how far
 * the player has got. The Dinks arrive on their own once the target is hit.
 */
export function ChallengesCard() {
  const q = useQuery({ queryKey: ['challenges'], queryFn: () => api<Challenge[]>('/me/challenges') })
  // Ended ones only if they finished them (a little trophy), so the card stays about what's on.
  const list = (q.data ?? []).filter((c) => c.state !== 'ENDED' || c.done)
  if (list.length === 0) return null

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 lg:col-span-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Challenges</h2>
        <span className="hidden text-xs text-mist/50 sm:inline">Hit the target, the Dinks drop in by themselves</span>
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {list.map((c) => {
          const share = Math.min(1, c.progress / c.target)
          return (
            <li key={c.id} className={`rounded-2xl border p-4 ${c.done ? 'border-lime/40 bg-lime/[0.06]' : 'border-white/10 bg-white/[0.02]'}`}>
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold text-cream">{c.title}</p>
                <span className="shrink-0 rounded-full bg-lime/15 px-2 py-0.5 text-xs font-bold text-lime">+{c.reward} Dinks</span>
              </div>
              {c.description && <p className="mt-1 text-sm text-mist/65">{c.description}</p>}
              {c.state === 'UPCOMING' ? (
                <p className="mt-3 text-sm text-lilac">
                  Starts {dayName(c.startsOn)}. {countOf(c.kind, c.target)} by {dayName(c.endsOn)}.
                </p>
              ) : (
                <>
                  <div
                    className="mt-3 h-2 rounded-full bg-white/[0.07]"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={c.target}
                    aria-valuenow={c.progress}
                    aria-label={`${c.title}: ${c.progress} of ${c.target}`}
                  >
                    <div className={`h-2 rounded-full ${c.done ? 'bg-lime' : 'bg-lilac'}`} style={{ width: `${Math.max(share * 100, c.progress > 0 ? 6 : 0)}%` }} />
                  </div>
                  <div className="mt-2 flex justify-between text-xs">
                    <span className={c.done ? 'font-semibold text-lime' : 'text-mist/70'}>
                      {c.done ? `Done! ${c.reward} Dinks are yours` : `${c.progress} of ${countOf(c.kind, c.target)}`}
                    </span>
                    {c.state === 'ON' && !c.done && <span className="text-mist/50">{endsIn(c)}</span>}
                  </div>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
