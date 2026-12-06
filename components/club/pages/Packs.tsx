'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, api, post, type MyPacks, type PackType } from '@/lib/club/api'
import { Page, PageHeader } from '@/components/club/ui'
import { PayPackOnline } from '@/components/club/PayOnline'
import { rupees } from '@/lib/club/time'

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })

/**
 * Game packs: what's on sale (with the price per game), and the member's own
 * packs with games left and when they run out. Bought online here or at the
 * front desk. A game is an hour on any court; Book a court uses them.
 */
export function Packs() {
  const queries = useQueryClient()
  const types = useQuery({ queryKey: ['pack-types'], queryFn: () => api<PackType[]>('/public/packs') })
  const mine = useQuery({ queryKey: ['packs'], queryFn: () => api<MyPacks>('/me/packs') })
  const drop = useMutation({
    mutationFn: (id: string) => post(`/me/packs/${id}/cancel`),
    onSuccess: () => queries.invalidateQueries({ queryKey: ['packs'] }),
  })

  const packs = mine.data?.packs ?? []
  const live = packs.filter((p) => p.usable)
  const waiting = packs.filter((p) => p.status === 'PENDING')
  const done = packs.filter((p) => p.status === 'ACTIVE' && !p.usable)

  return (
    <Page>
      <PageHeader title="Game packs" note="Pay for games in advance and save. One game is an hour on any court, booked as usual." />

      {mine.data && mine.data.gamesLeft > 0 && (
        <div className="mt-6 rounded-3xl border border-lime/30 bg-lime/[0.06] p-5">
          <p className="text-sm text-mist/70">Games left to use</p>
          <p className="font-display text-4xl font-extrabold text-lime tabular-nums">{mine.data.gamesLeft}</p>
          <p className="mt-1 text-sm text-mist/60">Pick &quot;Use my pack&quot; when you book a court.</p>
        </div>
      )}

      {(live.length > 0 || waiting.length > 0) && (
        <section className="mt-8">
          <h2 className="font-display text-lg font-bold">Your packs</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {live.map((p) => (
              <li key={p.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold text-cream">{p.name}</p>
                  <p className="text-sm tabular-nums text-lime">{p.gamesLeft} of {p.gamesTotal} left</p>
                </div>
                <div className="mt-2 h-2 rounded-full bg-white/[0.07]" role="progressbar" aria-valuemin={0} aria-valuemax={p.gamesTotal} aria-valuenow={p.gamesLeft} aria-label={`${p.name}: ${p.gamesLeft} games left`}>
                  <div className="h-2 rounded-full bg-lime" style={{ width: `${(p.gamesLeft / p.gamesTotal) * 100}%` }} />
                </div>
                {p.expiresAt && <p className="mt-2 text-xs text-mist/55">Use them by {day(p.expiresAt)}</p>}
              </li>
            ))}
            {waiting.map((p) => (
              <li key={p.id} className="rounded-2xl border border-amber-200/25 bg-amber-200/[0.04] p-4 text-sm">
                <p className="font-semibold text-cream">{p.name}</p>
                <p className="mt-1 text-mist/65">Waiting for payment. It turns on as soon as you&apos;ve paid.</p>
                <button type="button" onClick={() => drop.mutate(p.id)} disabled={drop.isPending} className="mt-2 text-xs text-mist/50 underline underline-offset-4">
                  Don&apos;t want it any more
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-display text-lg font-bold">Packs on sale</h2>
        {types.isLoading && <p className="mt-3 text-mist/50">Loading…</p>}
        {types.data?.length === 0 && <p className="mt-3 text-mist/55">No packs on sale right now. Ask at the front desk.</p>}
        <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {types.data?.map((t) => (
            <li key={t.id} className="flex flex-col rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              <p className="font-display text-xl font-bold">{t.name}</p>
              <p className="mt-1 text-sm text-mist/65">
                {t.games} {t.games === 1 ? 'game' : 'games'} · use within {t.validDays} days
              </p>
              <p className="mt-4 font-display text-3xl font-extrabold">{rupees(t.price)}</p>
              <p className="text-sm text-lime">{rupees(Math.round(t.price / t.games))} a game</p>
              <div className="mt-auto pt-4">
                <PayPackOnline type={t} />
                <p className="mt-2 text-xs text-mist/45">Or buy it at the front desk.</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {done.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-lg font-bold text-mist/70">Used up or expired</h2>
          <ul className="mt-2 space-y-1 text-sm text-mist/55">
            {done.map((p) => (
              <li key={p.id}>
                {p.name}: {p.gamesTotal - p.gamesLeft} of {p.gamesTotal} played{p.expiresAt ? `, ended ${day(p.expiresAt)}` : ''}
              </li>
            ))}
          </ul>
        </section>
      )}
      {drop.error && <p className="mt-3 text-sm text-coral">{drop.error instanceof ApiError ? drop.error.message : 'Something went wrong.'}</p>}
      <div className="h-16" />
    </Page>
  )
}
