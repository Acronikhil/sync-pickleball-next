'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError, EVENT_KINDS, api, post, type ClubEvent, type EventBoard, type WaitEntry } from '@/lib/club/api'
import { Page, PageHeader } from '@/components/club/ui'
import { BallLoader } from '@/components/club/motion'
import { DinkyFigure } from '@/components/dinky/DinkyFigure'
import { dayOf, rupees, timeOf } from '@/lib/club/time'
import { PayEntryOnline } from '@/components/club/PayOnline'

const PLACE = ['1st', '2nd', '3rd']
const MEDAL = ['🥇', '🥈', '🥉']

/**
 * Club events: what's coming up (with spots left), signing up and dropping
 * out, and results from the last three months, with the player's own place.
 */
export function Events() {
  const queries = useQueryClient()
  const board = useQuery({ queryKey: ['events'], queryFn: () => api<EventBoard>('/events') })
  const [error, setError] = useState<{ id: string; text: string } | null>(null)

  const act = useMutation({
    mutationFn: ({ id, what }: { id: string; what: 'register' | 'cancel' }) => post<EventBoard>(`/me/events/${id}/${what}`),
    onSuccess: (data) => {
      setError(null)
      queries.setQueryData(['events'], data)
    },
    onError: (e, v) => setError({ id: v.id, text: e instanceof ApiError ? e.message : 'Something went wrong. Please try again.' }),
  })

  const data = board.data
  return (
    <Page>
      <PageHeader title="Events" note="Tournaments, mixers and clinics at Sync. Sign up here, pay the entry at the club." />
      {board.isPending && (
        <div className="mt-16">
          <BallLoader label="Loading events" />
        </div>
      )}
      {board.isError && <p className="mt-8 text-coral">We couldn&apos;t load events. Please try again in a moment.</p>}

      {data && data.upcoming.length === 0 && (
        <div className="mt-10 flex flex-col items-center text-center">
          <DinkyFigure pose="paddle" className="block w-24" />
          <p className="mt-3 font-display text-lg font-bold">No events coming up just yet</p>
          <p className="mt-1 text-sm text-mist/60">Check back soon. New ones show up here first.</p>
        </div>
      )}

      {data && data.upcoming.length > 0 && (
        <ul className="mt-6 grid gap-4 lg:grid-cols-2">
          {data.upcoming.map((e) => (
            <EventCard
              key={e.id}
              event={e}
              busy={act.isPending && act.variables?.id === e.id}
              error={error?.id === e.id ? error.text : null}
              onRegister={() => act.mutate({ id: e.id, what: 'register' })}
              onCancel={() => window.confirm(`Drop out of ${e.title}?`) && act.mutate({ id: e.id, what: 'cancel' })}
            />
          ))}
        </ul>
      )}

      {data && data.past.length > 0 && (
        <>
          <h2 className="mt-12 font-display text-xl font-bold">Results</h2>
          <ul className="mt-3 grid gap-3 lg:grid-cols-2">
            {data.past.map((e) => (
              <li key={e.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-display font-bold">{e.title}</p>
                  <span className="shrink-0 text-xs text-mist/50">{dayOf(e.startsAt)}</span>
                </div>
                {e.myPlace && (
                  <p className="mt-1 text-sm font-semibold text-lime">
                    You came {PLACE[e.myPlace - 1]} {MEDAL[e.myPlace - 1]}
                  </p>
                )}
                {e.podium.length > 0 ? (
                  <ol className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-mist/75">
                    {e.podium.map((p) => (
                      <li key={p.place}>
                        <span aria-label={PLACE[p.place - 1]}>{MEDAL[p.place - 1]}</span> {p.name}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-2 text-sm text-mist/55">Played for fun, no podium.</p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="h-10" />
    </Page>
  )
}

/** A full event: join its waitlist, or see you're on it. Someone dropping out tells everyone waiting. */
function EventWait({ eventId }: { eventId: string }) {
  const queries = useQueryClient()
  const list = useQuery({ queryKey: ['waitlist'], queryFn: () => api<WaitEntry[]>('/me/waitlist') })
  const entry = list.data?.find((w) => w.eventId === eventId)
  const [error, setError] = useState<string | null>(null)
  const join = useMutation({
    mutationFn: () => post<WaitEntry>('/me/waitlist', { eventId }),
    onSuccess: () => queries.invalidateQueries({ queryKey: ['waitlist'] }),
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not join the waitlist.'),
  })
  const leave = useMutation({
    mutationFn: (id: string) => post(`/me/waitlist/${id}/leave`),
    onSuccess: () => queries.invalidateQueries({ queryKey: ['waitlist'] }),
  })
  if (entry) {
    return (
      <span className="flex items-center gap-3 text-sm">
        <span className="font-semibold text-lilac">{entry.status === 'NOTIFIED' ? 'A spot opened up!' : 'On the waitlist ✓'}</span>
        <button type="button" onClick={() => leave.mutate(entry.id)} className="text-mist/50 underline underline-offset-4">Leave</button>
      </span>
    )
  }
  return (
    <span className="flex flex-col gap-1">
      <button type="button" onClick={() => join.mutate()} disabled={join.isPending}
        className="club-press rounded-full border border-lilac/50 px-5 py-2 text-sm font-bold text-lilac hover:bg-lilac/10 disabled:opacity-50">
        {join.isPending ? 'Adding you…' : 'Full. Join the waitlist'}
      </button>
      {error && <span className="text-xs text-coral">{error}</span>}
    </span>
  )
}

export function EventCard({ event: e, busy, error, onRegister, onCancel }: {
  event: ClubEvent
  busy: boolean
  error: string | null
  onRegister: () => void
  onCancel: () => void
}) {
  const left = Math.max(0, e.capacity - e.taken)
  const mine = e.myStatus === 'REGISTERED' || e.myStatus === 'CHECKED_IN'
  const podium = e.firstChips + e.secondChips + e.thirdChips > 0
  return (
    <li className={`flex flex-col rounded-3xl border p-5 ${mine ? 'border-lime/40 bg-lime/[0.05]' : 'border-white/10 bg-white/[0.03]'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="rounded-full bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-lilac">
            {EVENT_KINDS[e.kind]}
          </span>
          <h2 className="mt-2 font-display text-xl font-bold">{e.title}</h2>
          <p className="mt-0.5 text-sm text-mist/70">
            {dayOf(e.startsAt)} · {timeOf(e.startsAt)} to {timeOf(e.endsAt)}
          </p>
          {e.coachName && <p className="mt-0.5 text-sm font-semibold text-lilac">With {e.coachName}</p>}
        </div>
        <span className="shrink-0 text-right text-sm font-semibold">{e.fee > 0 ? rupees(e.fee) : 'Free'}</span>
      </div>
      {e.description && <p className="mt-3 text-sm text-mist/75">{e.description}</p>}
      <p className="mt-3 text-sm text-lime">
        {e.playChips > 0 && `+${e.playChips} Dinks for playing`}
        {e.playChips > 0 && podium && ' · '}
        {podium && `podium ${[e.firstChips, e.secondChips, e.thirdChips].filter((n) => n > 0).join(' / ')} Dinks`}
      </p>
      <div className="mt-4">
        <div className="flex justify-between text-xs text-mist/60">
          <span>{e.capacity === 1 ? (left === 0 ? 'Private lesson, booked' : 'Private lesson, available') : left === 0 ? 'Full' : `${left} of ${e.capacity} spots left`}</span>
          <span>{e.taken} signed up</span>
        </div>
        <div className="mt-1 h-1.5 rounded-full bg-white/5">
          <div className="h-1.5 rounded-full bg-lilac" style={{ width: `${Math.min(100, (e.taken / e.capacity) * 100)}%` }} />
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        {mine ? (
          <>
            <span className="text-sm font-semibold text-lime">You&apos;re in ✓</span>
            {e.fee > 0 && (
              <span className="text-sm text-mist/65">{e.myPaid ? 'Entry paid online' : 'Pay the entry at the desk'}</span>
            )}
            {!e.myPaid && (
              <button onClick={onCancel} disabled={busy} className="text-sm text-mist/55 underline underline-offset-4 disabled:opacity-50">
                Drop out
              </button>
            )}
          </>
        ) : left === 0 ? (
          <EventWait eventId={e.id} />
        ) : (
          <button
            onClick={onRegister}
            disabled={busy}
            className="club-press rounded-full bg-lime px-5 py-2 text-sm font-bold text-night disabled:bg-white/10 disabled:text-mist/50"
          >
            {busy ? 'Signing you up…' : 'Sign me up'}
          </button>
        )}
      </div>
      <PayEntryOnline event={e} />
      {error && <p className="mt-2 text-sm text-coral" role="alert">{error}</p>}
    </li>
  )
}
