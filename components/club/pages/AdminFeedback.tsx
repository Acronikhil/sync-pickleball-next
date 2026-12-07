'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { ApiError, api, put, type FeedbackSummary } from '@/lib/club/api'

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })

/**
 * What players think: how their games went (asked an hour after each game),
 * the average over 90 days, who tapped through to review on Google, and every
 * comment. Low ratings and "call me" requests come first to the eye.
 */
export function AdminFeedback() {
  const queries = useQueryClient()
  const q = useQuery({ queryKey: ['admin-feedback'], queryFn: () => api<FeedbackSummary>('/admin/feedback') })
  const settings = useQuery({ queryKey: ['feedback-settings'], queryFn: () => api<{ googleReviewUrl: string }>('/admin/feedback/settings') })
  const [url, setUrl] = useState<string | null>(null)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  useEffect(() => {
    if (settings.data && url === null) setUrl(settings.data.googleReviewUrl)
  }, [settings.data, url])
  const save = useMutation({
    mutationFn: () => put<{ googleReviewUrl: string }>('/admin/feedback/settings', { googleReviewUrl: url ?? '' }),
    onSuccess: (s) => {
      queries.setQueryData(['feedback-settings'], s)
      setNote({ ok: true, text: s.googleReviewUrl ? 'Saved. Happy players now get this link.' : 'Saved. No review link for now.' })
    },
    onError: (e) => setNote({ ok: false, text: e instanceof ApiError ? e.message : 'Could not save.' }),
  })
  const f = q.data
  const most = f ? Math.max(1, ...f.stars) : 1

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Feedback</h1>
      <p className="mt-1 text-sm text-mist/55">
        About an hour after each game, the player is asked how it was. Four or five stars: they&apos;re asked to say so on Google. Three or fewer: it comes to you here.
      </p>

      {f && (
        <div className="club-stagger mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <section className="club-rise rounded-3xl border border-white/10 bg-[#120c25] p-5">
            <p className="text-xs text-mist/55">Average, last 90 days</p>
            <p className="mt-1 font-display text-5xl font-extrabold text-lime">
              {f.answered ? f.average.toFixed(1) : '–'}<span className="text-2xl text-mist/50"> / 5</span>
            </p>
            <p className="mt-1 text-sm text-mist/60">
              {f.answered} of {f.asked} players answered · {f.toGoogle} went on to Google
            </p>
            <div className="mt-4 space-y-1.5">
              {[5, 4, 3, 2, 1].map((n) => (
                <div key={n} className="flex items-center gap-2 text-xs">
                  <span className="w-8 text-mist/60">{n} ★</span>
                  <div className="h-2 flex-1 rounded-full bg-white/[0.06]">
                    <div className={`club-grow h-2 rounded-full ${n >= 4 ? 'bg-lime' : n === 3 ? 'bg-amber-200' : 'bg-coral'}`} style={{ width: `${(f.stars[n - 1] / most) * 100}%` }} />
                  </div>
                  <span className="w-6 text-right tabular-nums text-mist/60">{f.stars[n - 1]}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="club-rise rounded-3xl border border-white/10 bg-[#120c25] p-5">
            <p className="font-display font-bold">Your Google review link</p>
            <p className="mt-1 text-sm text-mist/55">
              In your Google Business Profile, choose <strong className="text-cream">Ask for reviews</strong>, copy the link and paste it here.
            </p>
            <input className="club-field mt-3 w-full" inputMode="url" placeholder="https://g.page/r/..." value={url ?? ''}
              onChange={(e) => setUrl(e.target.value)} aria-label="Google review link" />
            {note && <p className={`mt-2 text-sm ${note.ok ? 'text-lime' : 'text-coral'}`} role="status">{note.text}</p>}
            <button type="button" onClick={() => save.mutate()} disabled={save.isPending}
              className="club-press mt-3 rounded-xl bg-lime px-4 py-2.5 text-sm font-semibold text-night disabled:opacity-50">
              {save.isPending ? 'Saving…' : 'Save link'}
            </button>
          </section>
        </div>
      )}

      <h2 className="mt-10 font-display text-lg font-bold">What players said</h2>
      {f && f.recent.length === 0 && <p className="mt-3 text-sm text-mist/55">No answers yet. They arrive after games are marked played.</p>}
      <ul className="mt-3 space-y-2">
        {f?.recent.map((r) => (
          <li key={r.id} className={`rounded-2xl border px-4 py-3 text-sm ${r.rating <= 2 ? 'border-coral/40 bg-coral/[0.06]' : r.rating === 3 ? 'border-amber-200/25 bg-amber-200/[0.04]' : 'border-white/10 bg-white/[0.03]'}`}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-display text-base tracking-wider text-lime" aria-label={`${r.rating} stars`}>
                {'★'.repeat(r.rating)}<span className="text-white/15">{'★'.repeat(5 - r.rating)}</span>
              </span>
              <span className="font-semibold text-cream">{r.name ?? 'Member'}</span>
              {r.wantsCall && r.phone && (
                <a href={`tel:${r.phone}`} className="rounded-full bg-coral/20 px-2 py-0.5 text-xs font-bold text-coral">Wants a call · {r.phone}</a>
              )}
              {r.reviewed && <span className="rounded-full bg-lime/15 px-2 py-0.5 text-xs font-bold text-lime">Went to Google</span>}
              <span className="ml-auto text-xs text-mist/50">Game {when(r.playedAt)}</span>
            </div>
            {r.comment && <p className="mt-1.5 text-mist/80">&ldquo;{r.comment}&rdquo;</p>}
          </li>
        ))}
      </ul>
      <div className="h-16" />
    </main>
  )
}
