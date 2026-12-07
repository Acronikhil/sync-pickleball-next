'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError, api, post, type FeedbackPending } from '@/lib/club/api'
import { dayOf, timeOf } from '@/lib/club/time'

const WORDS = ['', 'Not good', 'Could be better', 'Okay', 'Good', 'Loved it']

/**
 * "How was your game?" on the member home, for the last game they haven't
 * rated. Four or five stars: thanks, and a nudge to say so on Google. Three or
 * fewer: what went wrong, and whether they'd like a call. That goes to the
 * owner only.
 */
export function FeedbackCard() {
  const queries = useQueryClient()
  const q = useQuery({ queryKey: ['feedback-pending'], queryFn: () => api<FeedbackPending | undefined>('/me/feedback/pending').then((p) => p ?? null) })
  const [stars, setStars] = useState(0)
  const [comment, setComment] = useState('')
  const [call, setCall] = useState(false)
  const [done, setDone] = useState<{ rating: number; reviewUrl: string | null } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const send = useMutation({
    mutationFn: (rating: number) => post<{ rating: number; reviewUrl: string | null }>(`/me/feedback/${q.data!.id}`, { rating, comment, wantsCall: call }),
    onSuccess: (t) => setDone(t),
    onError: (e) => setError(e instanceof ApiError ? e.message : 'That didn’t go through. Please try again.'),
  })

  if (!q.data && !done) return null
  const game = q.data

  if (done) {
    const happy = done.rating >= 4
    return (
      <section className="club-rise rounded-3xl border border-lime/30 bg-lime/[0.06] p-5 lg:col-span-2">
        <p className="font-display text-lg font-bold">{happy ? 'Thank you! That made our day.' : 'Thanks for telling us.'}</p>
        <p className="mt-1 text-sm text-mist/70">
          {happy
            ? done.reviewUrl ? 'Would you say it on Google too? It helps new players find us.' : 'See you on court soon.'
            : call ? 'The owner will give you a call.' : 'The owner reads every one of these.'}
        </p>
        <div className="mt-3 flex gap-2">
          {happy && done.reviewUrl && (
            <a href={done.reviewUrl} target="_blank" rel="noopener noreferrer"
              onClick={() => post(`/me/feedback/${game?.id}/review`).catch(() => undefined)}
              className="club-press rounded-full bg-lime px-4 py-2 text-sm font-semibold text-night">
              Review us on Google
            </a>
          )}
          <button type="button" onClick={() => queries.setQueryData(['feedback-pending'], null)} className="rounded-full px-3 py-2 text-sm text-mist/60">
            Close
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="club-rise rounded-3xl border border-white/10 bg-white/[0.03] p-5 lg:col-span-2">
      <p className="font-display text-lg font-bold">How was your game?</p>
      <p className="text-sm text-mist/60">
        {dayOf(game!.startsAt)} at {timeOf(game!.startsAt)}{game!.court ? `, ${game!.court}` : ''}
      </p>
      <div className="mt-3 flex items-center gap-1" role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} star${n === 1 ? '' : 's'}: ${WORDS[n]}`}
            disabled={send.isPending}
            onClick={() => {
              setStars(n)
              setError(null)
              if (n >= 4) send.mutate(n)
            }}
            className={`club-press text-4xl leading-none transition-transform ${n <= stars ? 'text-lime' : 'text-white/20 hover:text-white/40'}`}>
            ★
          </button>
        ))}
        {stars > 0 && <span className="ml-2 text-sm text-mist/70">{WORDS[stars]}</span>}
      </div>
      {stars > 0 && stars <= 3 && (
        <div className="mt-3 space-y-3">
          <textarea className="club-field w-full" rows={3} maxLength={1000} placeholder="What could we do better? Only the owner sees this."
            value={comment} onChange={(e) => setComment(e.target.value)} aria-label="What could we do better" />
          <label className="flex items-center gap-2 text-sm text-mist/70">
            <input type="checkbox" checked={call} onChange={(e) => setCall(e.target.checked)} className="size-4 accent-[#d8f65a]" />
            I&apos;d like a call about it
          </label>
          <button type="button" disabled={send.isPending} onClick={() => send.mutate(stars)}
            className="club-press rounded-full bg-lime px-4 py-2 text-sm font-semibold text-night disabled:opacity-50">
            {send.isPending ? 'Sending…' : 'Send to the owner'}
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-coral" role="alert">{error}</p>}
    </section>
  )
}
