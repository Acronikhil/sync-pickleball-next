'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError, api, post, type Booking } from '@/lib/club/api'
import { StatusBadge } from '@/components/club/StatusBadge'
import { WalkInForm } from '@/components/club/WalkInForm'
import { addDays, dayOf, rupees, timeOf, todayIso } from '@/lib/club/time'

/** The front desk: the day's games (mark played or missed) and District/Hudle claims to check. */
export function Desk() {
  const queries = useQueryClient()
  const [date, setDate] = useState(todayIso)
  const [flash, setFlash] = useState<string | null>(null)
  const [walkIn, setWalkIn] = useState(false)
  const day = useQuery({ queryKey: ['desk', date], queryFn: () => api<Booking[]>(`/staff/bookings?date=${date}`) })
  const claims = useQuery({ queryKey: ['claims'], queryFn: () => api<Booking[]>('/staff/bookings/claims') })

  const act = useMutation({
    mutationFn: ({ id, action, body }: { id: string; action: string; body?: unknown }) =>
      post<{ chipsGranted?: number } | undefined>(`/staff/bookings/${id}/${action}`, body),
    onSuccess: (res, vars) => {
      const chips = res?.chipsGranted
      setFlash(
        vars.action === 'reject'
          ? 'Claim turned down. The player will see why.'
          : vars.action === 'no-show'
            ? 'Marked as missed.'
            : chips
              ? `Done. ${chips} Dinks sent to the player.`
              : 'Done. Dinks will be paid once the game has been played.',
      )
      queries.invalidateQueries({ queryKey: ['desk'] })
      queries.invalidateQueries({ queryKey: ['claims'] })
    },
  })

  const games = (day.data ?? []).filter((b) => b.status !== 'CANCELLED' && b.status !== 'CLAIMED' && b.status !== 'REJECTED')
  const now = Date.now()

  return (
    <main className="mx-auto max-w-5xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Front desk</h1>

      {flash && (
        <p role="status" className="mt-4 rounded-xl bg-lime/10 px-4 py-2.5 text-sm text-lime">
          {flash}
        </p>
      )}
      {act.error && (
        <p role="alert" className="mt-4 rounded-xl bg-coral/10 px-4 py-2.5 text-sm text-coral">
          {act.error instanceof ApiError ? act.error.message : 'Something went wrong.'}
        </p>
      )}

      {/* Claims */}
      <section className="mt-6">
        <h2 className="font-display text-lg font-bold">
          Claims to check{' '}
          {claims.data && claims.data.length > 0 && (
            <span className="ml-1 rounded-full bg-amber-300/20 px-2 py-0.5 text-sm text-amber-200">{claims.data.length}</span>
          )}
        </h2>
        <p className="mt-1 text-sm text-mist/60">Find each one on the District or Hudle partner dashboard, then approve it.</p>
        {claims.data?.length === 0 && <p className="mt-3 text-mist/50">Nothing waiting.</p>}
        <ul className="mt-3 space-y-3">
          {claims.data?.map((b) => (
            <ClaimRow key={b.id} b={b} busy={act.isPending} onVerify={(amount) => act.mutate({ id: b.id, action: 'verify', body: { amount } })} onReject={(reason) => act.mutate({ id: b.id, action: 'reject', body: { reason } })} />
          ))}
        </ul>
      </section>

      {/* The day's games */}
      <section className="mt-10">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">Games on {dayOf(date)}</h2>
          <div className="flex items-center gap-1">
            <button onClick={() => setDate(addDays(date, -1))} className="rounded-lg border border-white/15 px-3 py-1.5" aria-label="Previous day">‹</button>
            <button onClick={() => setDate(todayIso())} className="rounded-lg border border-white/15 px-3 py-1.5 text-sm">Today</button>
            <button onClick={() => setDate(addDays(date, 1))} className="rounded-lg border border-white/15 px-3 py-1.5" aria-label="Next day">›</button>
          </div>
        </div>
        {walkIn ? (
          <WalkInForm
            key={date}
            date={date}
            onDone={(b) => {
              setWalkIn(false)
              setFlash(`Booked ${b.courtName} for ${b.playerName ?? 'the guest'}.`)
            }}
          />
        ) : (
          <button onClick={() => setWalkIn(true)} className="mt-4 rounded-xl border border-lime/60 px-4 py-2 text-sm font-semibold text-lime">
            + Book a walk-in
          </button>
        )}
        {day.isLoading && <p className="mt-3 text-mist/50">Loading…</p>}
        {day.data && games.length === 0 && <p className="mt-3 text-mist/50">No games booked.</p>}
        <ul className="mt-3 divide-y divide-white/5 rounded-2xl border border-white/10">
          {games.map((b) => {
            const started = new Date(b.startsAt).getTime() <= now
            return (
              <li key={b.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-x-3 gap-y-3 p-4 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:items-center">
                <div>
                  <p className="font-display font-bold leading-tight">{timeOf(b.startsAt)}</p>
                  <p className="text-xs text-mist/50">to {timeOf(b.endsAt)}</p>
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{b.playerName ?? 'Guest'}</p>
                  <p className="truncate text-xs text-mist/55">
                    {b.courtName ?? b.source}
                    {b.playerPhone && (
                      <>
                        {' · '}
                        <a href={`tel:${b.playerPhone}`} className="tabular-nums hover:text-cream">{b.playerPhone}</a>
                      </>
                    )}
                  </p>
                  {(b.payMode === 'AT_CLUB' && b.toPay > 0) || b.chipsUsed > 0 || b.payMode === 'PACK' ? (
                    <p className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      {b.payMode === 'PACK' && (
                        <span className="rounded-full bg-lilac/15 px-2 py-0.5 text-lilac">From a pack, nothing to collect</span>
                      )}
                      {b.payMode === 'AT_CLUB' && b.toPay > 0 && (
                        <span className="rounded-full bg-amber-200/10 px-2 py-0.5 text-amber-200">Collect {rupees(b.toPay)}</span>
                      )}
                      {b.chipsUsed > 0 && (
                        <span className="rounded-full bg-lime/10 px-2 py-0.5 text-lime">{b.chipsUsed} Dinks used</span>
                      )}
                    </p>
                  ) : null}
                </div>
                {b.status === 'CONFIRMED' && started ? (
                  <div className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-1 sm:flex">
                    <button disabled={act.isPending} onClick={() => act.mutate({ id: b.id, action: 'played' })} className="club-press rounded-xl bg-lime px-4 py-2.5 text-sm font-semibold text-night disabled:opacity-50">
                      Played
                    </button>
                    <button disabled={act.isPending} onClick={() => act.mutate({ id: b.id, action: 'no-show' })} className="club-press rounded-xl border border-white/15 px-4 py-2.5 text-sm disabled:opacity-50">
                      Missed
                    </button>
                  </div>
                ) : (
                  <div className="col-start-2 sm:col-start-auto">
                    <StatusBadge status={b.status} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}

function ClaimRow({ b, busy, onVerify, onReject }: { b: Booking; busy: boolean; onVerify: (amount: number) => void; onReject: (reason: string) => void }) {
  const [amount, setAmount] = useState(String(b.amount))
  return (
    <li className="rounded-2xl border border-amber-200/20 bg-amber-200/[0.04] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-display font-bold">
          {b.source === 'DISTRICT' ? 'District' : 'Hudle'} · <span className="tracking-wide text-lime">{b.externalRef}</span>
        </p>
        <p className="text-sm text-mist/60">
          {dayOf(b.startsAt)}, {timeOf(b.startsAt)} to {timeOf(b.endsAt)}
        </p>
      </div>
      <p className="mt-1 text-sm text-mist/70">
        {b.playerName} · {b.playerPhone}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm text-mist/70">
          Paid ₹
          <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className="w-24 rounded-lg border border-white/15 bg-night/60 px-2 py-1.5 outline-none focus:border-lime" />
        </label>
        <button disabled={busy} onClick={() => onVerify(Number(amount || 0))} className="rounded-lg bg-lime px-3 py-1.5 text-sm font-semibold text-night">
          Found it, approve
        </button>
        <button
          disabled={busy}
          onClick={() => {
            const reason = prompt('Why are you turning it down? The player will see this.', "We couldn't find this booking.")
            if (reason !== null) onReject(reason)
          }}
          className="rounded-lg border border-white/15 px-3 py-1.5 text-sm"
        >
          Not found
        </button>
      </div>
    </li>
  )
}
