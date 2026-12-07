'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ApiError, LEVEL_NAMES, api, post,
  type Availability, type Booking, type GameLevel, type OpenGame,
} from '@/lib/club/api'
import { Page, PageHeader } from '@/components/club/ui'
import { BallLoader } from '@/components/club/motion'
import { DinkyFigure } from '@/components/dinky/DinkyFigure'
import { addDays, clock, dayOf, rupees, timeOf, todayIso } from '@/lib/club/time'

const LEVEL_LOOK: Record<GameLevel, string> = {
  ANY: 'bg-white/[0.08] text-mist/80',
  BEGINNER: 'bg-emerald-400/15 text-emerald-300',
  INTERMEDIATE: 'bg-lilac/15 text-lilac',
  ADVANCED: 'bg-[#ffd23f]/15 text-[#ffd23f]',
}

/**
 * Open games: players looking for players. Join one, or post your own (from
 * a booking you have, or a time; the court is booked when it fills up).
 */
export function OpenGames() {
  const queries = useQueryClient()
  const list = useQuery({ queryKey: ['open-games'], queryFn: () => api<OpenGame[]>('/me/open-games'), refetchInterval: 30_000 })
  const [level, setLevel] = useState<GameLevel | 'ALL'>('ALL')
  const [posting, setPosting] = useState(false)
  const [presetBooking, setPresetBooking] = useState<string | null>(null)
  const [error, setError] = useState<{ id: string; text: string } | null>(null)

  // Coming from "Need players?" after booking: open the form with that booking.
  useEffect(() => {
    const b = new URLSearchParams(window.location.search).get('booking')
    if (b) {
      setPresetBooking(b)
      setPosting(true)
    }
  }, [])

  const act = useMutation({
    mutationFn: ({ id, what }: { id: string; what: 'join' | 'leave' | 'cancel' }) => post(`/me/open-games/${id}/${what}`),
    onSuccess: () => {
      setError(null)
      queries.invalidateQueries({ queryKey: ['open-games'] })
      queries.invalidateQueries({ queryKey: ['bookings'] })
    },
    onError: (e, v) => setError({ id: v.id, text: e instanceof ApiError ? e.message : 'Something went wrong. Please try again.' }),
  })

  const games = (list.data ?? []).filter((g) => level === 'ALL' || g.level === level || g.level === 'ANY')
  const mine = games.filter((g) => g.mine)
  const others = games.filter((g) => !g.mine && g.status === 'OPEN')

  return (
    <Page>
      <PageHeader title="Open games" note="Short of players? Post a game. Looking for one? Join in. All levels have a game here.">
        <button type="button" onClick={() => setPosting(true)} className="club-press rounded-full bg-lime px-5 py-2.5 text-sm font-bold text-night">
          + Post a game
        </button>
      </PageHeader>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Level">
        {(['ALL', 'BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const).map((l) => (
          <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}
            className={`club-tab rounded-full px-4 py-1.5 text-sm font-semibold ${level === l ? 'bg-lime text-night' : 'bg-white/[0.06] text-mist/70'}`}>
            {l === 'ALL' ? 'All levels' : LEVEL_NAMES[l]}
          </button>
        ))}
      </div>

      {posting && (
        <PostGame
          presetBooking={presetBooking}
          onClose={() => {
            setPosting(false)
            setPresetBooking(null)
          }}
          onPosted={() => {
            setPosting(false)
            setPresetBooking(null)
            queries.invalidateQueries({ queryKey: ['open-games'] })
          }}
        />
      )}

      {list.isPending && <div className="mt-16"><BallLoader label="Finding games" /></div>}

      {mine.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-lg font-bold">Your games</h2>
          <ul className="mt-3 grid gap-4 lg:grid-cols-2">
            {mine.map((g) => <GameCard key={g.id} g={g} busy={act.isPending && act.variables?.id === g.id} error={error?.id === g.id ? error.text : null} onAct={(what) => act.mutate({ id: g.id, what })} />)}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-display text-lg font-bold">Looking for players</h2>
        {list.data && others.length === 0 && (
          <div className="mt-6 flex flex-col items-center text-center">
            <DinkyFigure pose="paddle" className="block w-24" />
            <p className="mt-3 font-display text-lg font-bold">No open games right now</p>
            <p className="mt-1 text-sm text-mist/60">Be the first: post a game and others will join.</p>
          </div>
        )}
        <ul className="club-stagger mt-3 grid gap-4 lg:grid-cols-2">
          {others.map((g) => <GameCard key={g.id} g={g} busy={act.isPending && act.variables?.id === g.id} error={error?.id === g.id ? error.text : null} onAct={(what) => act.mutate({ id: g.id, what })} />)}
        </ul>
      </section>
      <div className="h-16" />
    </Page>
  )
}

function GameCard({ g, busy, error, onAct }: { g: OpenGame; busy: boolean; error: string | null; onAct: (what: 'join' | 'leave' | 'cancel') => void }) {
  const left = g.spots - g.players.length
  const off = g.status === 'CANCELLED' || g.status === 'NO_COURT'
  return (
    <li className={`club-rise flex flex-col rounded-3xl border p-5 ${off ? 'border-white/5 opacity-60' : g.mine ? 'border-lime/40 bg-lime/[0.05]' : 'border-white/10 bg-white/[0.03]'}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${LEVEL_LOOK[g.level]}`}>{LEVEL_NAMES[g.level]}</span>
          <p className="mt-2 font-display text-xl font-bold">{dayOf(g.startsAt)}, {timeOf(g.startsAt)}</p>
          <p className="text-sm text-mist/65">
            to {timeOf(g.endsAt)} · {g.booked ? (g.court ?? 'Court booked') : 'Court booked when full'}
          </p>
        </div>
        <span className="shrink-0 text-right text-sm">
          <span className="block font-semibold">{g.pricePerHead > 0 ? `${rupees(g.pricePerHead)} each` : ''}</span>
          <span className="block text-xs text-mist/50">shared court fee</span>
        </span>
      </div>
      {g.note && <p className="mt-3 text-sm text-mist/75">&ldquo;{g.note}&rdquo;</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {g.players.map((p) => (
          <span key={p.id} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${p.host ? 'bg-lime/15 text-lime' : 'bg-white/[0.07] text-mist/80'}`}>
            {p.name}{p.host ? ' (host)' : ''}
          </span>
        ))}
        {Array.from({ length: Math.max(0, left) }).map((_, i) => (
          <span key={i} className="rounded-full border border-dashed border-white/20 px-2.5 py-1 text-xs text-mist/40">Open spot</span>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3">
        {g.status === 'NO_COURT' ? (
          <span className="text-sm text-coral">It filled up, but every court was taken by then. This one&apos;s off.</span>
        ) : g.status === 'CANCELLED' ? (
          <span className="text-sm text-mist/60">Called off.</span>
        ) : g.hosting ? (
          <>
            <span className="text-sm font-semibold text-lime">{left === 0 ? 'Full, see you on court!' : `${left} more to go`}</span>
            <button type="button" disabled={busy} onClick={() => window.confirm('Call off this game? Your court booking stays yours to keep or cancel.') && onAct('cancel')}
              className="text-sm text-mist/55 underline underline-offset-4">Call it off</button>
          </>
        ) : g.mine ? (
          <>
            <span className="text-sm font-semibold text-lime">You&apos;re in ✓</span>
            <button type="button" disabled={busy} onClick={() => onAct('leave')} className="text-sm text-mist/55 underline underline-offset-4">Leave</button>
          </>
        ) : (
          <button type="button" disabled={busy || left <= 0} onClick={() => onAct('join')}
            className="club-press rounded-full bg-lime px-5 py-2 text-sm font-bold text-night disabled:bg-white/10 disabled:text-mist/50">
            {busy ? 'Joining…' : left === 1 ? 'Take the last spot' : 'Join this game'}
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-coral" role="alert">{error}</p>}
    </li>
  )
}

function PostGame({ presetBooking, onClose, onPosted }: { presetBooking: string | null; onClose: () => void; onPosted: () => void }) {
  const bookings = useQuery({ queryKey: ['bookings'], queryFn: () => api<Booking[]>('/me/bookings') })
  const upcoming = (bookings.data ?? []).filter((b) => b.status === 'CONFIRMED' && b.courtId && new Date(b.startsAt).getTime() > Date.now())
  const [use, setUse] = useState<'booking' | 'time'>(presetBooking ? 'booking' : 'time')
  const [bookingId, setBookingId] = useState(presetBooking ?? '')
  const [date, setDate] = useState(todayIso())
  const [start, setStart] = useState('')
  const [slots, setSlots] = useState(1)
  const [level, setLevel] = useState<GameLevel>('ANY')
  const [spots, setSpots] = useState(4)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const day = useQuery({ queryKey: ['availability', date], queryFn: () => api<Availability>(`/public/availability?date=${date}`), enabled: use === 'time' })
  const times = useMemo(() => (day.data?.slots ?? []).filter((s) => s.freeCourts.length > 0
    && new Date(`${date}T${s.start.slice(0, 5)}:00+05:30`).getTime() > Date.now() + 30 * 60_000), [day.data, date])

  useEffect(() => {
    if (!bookingId && upcoming.length > 0 && use === 'booking') setBookingId(upcoming[0].id)
  }, [upcoming, bookingId, use])

  const send = useMutation({
    mutationFn: () => post('/me/open-games', use === 'booking'
      ? { bookingId, level, spots, note }
      : { date, start, slots, level, spots, note }),
    onSuccess: onPosted,
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not post the game. Please try again.'),
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (use === 'booking' && !bookingId) return setError('Pick one of your bookings.')
    if (use === 'time' && !start) return setError('Pick a time.')
    send.mutate()
  }

  const option = (on: boolean) => `club-press flex-1 rounded-xl border py-2.5 text-sm font-semibold ${on ? 'border-lime bg-lime text-night' : 'border-white/15'}`

  return (
    <form onSubmit={submit} noValidate className="club-slide-up mt-6 space-y-4 rounded-3xl border border-lime/25 bg-[#120c25] p-5">
      <div className="flex items-center justify-between">
        <p className="font-display text-lg font-bold">Post a game</p>
        <button type="button" onClick={onClose} className="text-sm text-mist/55">Close</button>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setUse('booking')} className={option(use === 'booking')} disabled={upcoming.length === 0}>I have a booking</button>
        <button type="button" onClick={() => setUse('time')} className={option(use === 'time')}>Pick a time</button>
      </div>
      {use === 'booking' ? (
        <label className="block text-sm">
          <span className="font-semibold text-mist/70">Your booking</span>
          <select className="club-field club-select mt-2 w-full" value={bookingId} onChange={(e) => setBookingId(e.target.value)}>
            {upcoming.map((b) => <option key={b.id} value={b.id}>{dayOf(b.startsAt)}, {timeOf(b.startsAt)} to {timeOf(b.endsAt)} · {b.courtName}</option>)}
          </select>
        </label>
      ) : (
        <>
          <div className="flex gap-1.5 overflow-x-auto club-scroll-x pb-1">
            {Array.from({ length: 7 }, (_, i) => addDays(todayIso(), i)).map((d) => (
              <button key={d} type="button" onClick={() => { setDate(d); setStart('') }}
                className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold ${d === date ? 'bg-lime text-night' : 'bg-white/[0.06] text-mist/70'}`}>
                {d === todayIso() ? 'Today' : dayOf(d)}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
            {times.map((s) => (
              <button key={s.start} type="button" onClick={() => setStart(s.start)}
                className={`rounded-lg py-2 text-xs font-semibold ${start === s.start ? 'bg-lime text-night' : 'bg-white/[0.05] text-mist/75'}`}>
                {clock(s.start)}
              </button>
            ))}
            {day.data && times.length === 0 && <p className="col-span-full text-sm text-mist/55">No free courts left that day.</p>}
          </div>
          <div className="flex gap-2">
            {[1, 2].map((n) => <button key={n} type="button" onClick={() => setSlots(n)} className={option(slots === n)}>{n} hr</button>)}
          </div>
          <p className="text-xs text-mist/50">The court is booked in your name when the game fills up, if one is still free then.</p>
        </>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-semibold text-mist/70">Level</span>
          <select className="club-field club-select mt-2 w-full" value={level} onChange={(e) => setLevel(e.target.value as GameLevel)}>
            {(Object.keys(LEVEL_NAMES) as GameLevel[]).map((l) => <option key={l} value={l}>{LEVEL_NAMES[l]}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="font-semibold text-mist/70">Players, you included</span>
          <select className="club-field club-select mt-2 w-full" value={spots} onChange={(e) => setSpots(Number(e.target.value))}>
            <option value={2}>2 (singles)</option>
            <option value={4}>4 (doubles)</option>
            <option value={6}>6 (rotating doubles)</option>
            <option value={8}>8 (rotating doubles)</option>
          </select>
        </label>
      </div>
      <input className="club-field w-full" maxLength={200} placeholder="A note (optional): friendly, bring water, fast pace…" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
      {error && <p className="text-sm text-coral" role="alert">{error}</p>}
      <button disabled={send.isPending} className="club-press w-full rounded-xl bg-lime py-3 font-semibold text-night disabled:opacity-50">
        {send.isPending ? 'Posting…' : 'Post it'}
      </button>
    </form>
  )
}
