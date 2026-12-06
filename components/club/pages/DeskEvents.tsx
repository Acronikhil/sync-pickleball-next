'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError, EVENT_KINDS, api, patch, post, type Coach, type DeskEvent, type EventEntry, type EventKind } from '@/lib/club/api'
import { useAuth } from '@/lib/club/auth'
import { addDays, dayOf, rupees, timeOf, todayIso } from '@/lib/club/time'

const PLACE = ['1st', '2nd', '3rd']

/** "2026-12-12" and "18:30" in India time, as an instant. */
const at = (day: string, time: string) => new Date(`${day}T${time}:00+05:30`).toISOString()

/**
 * Events at the front desk: everyone signed up, check-in on the day, and the
 * podium. Finishing pays the Dinks (taking part, and 1st to 3rd). Admins also
 * create events here and can cancel one.
 */
export function DeskEvents() {
  const { me } = useAuth()
  const queries = useQueryClient()
  const list = useQuery({ queryKey: ['desk-events'], queryFn: () => api<DeskEvent[]>('/staff/events') })
  const [open, setOpen] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const admin = me?.role === 'ADMIN'

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Events</h1>
          <p className="mt-1 text-sm text-mist/55">Check people in on the day, then record the podium to pay the Dinks.</p>
        </div>
        {admin && !creating && (
          <button onClick={() => setCreating(true)} className="club-press rounded-full bg-lime px-4 py-2 text-sm font-semibold text-night">
            New event
          </button>
        )}
      </div>

      {creating && (
        <NewEvent
          onDone={(id) => {
            setCreating(false)
            queries.invalidateQueries({ queryKey: ['desk-events'] })
            queries.invalidateQueries({ queryKey: ['events'] })
            if (id) setOpen(id)
          }}
        />
      )}

      {list.isLoading && <p className="mt-6 text-mist/50">Loading…</p>}
      {list.data && list.data.length === 0 && !creating && (
        <p className="mt-6 rounded-3xl border border-white/10 bg-[#120c25] p-6 text-mist/60">
          No events coming up. {admin ? 'Create one with "New event".' : 'An admin can create one.'}
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {list.data?.map((e) => (
          <li key={e.id} className="rounded-2xl border border-white/10 bg-[#120c25]">
            <button onClick={() => setOpen(open === e.id ? null : e.id)} aria-expanded={open === e.id}
              className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left">
              <span>
                <span className="block font-display font-bold">{e.title}</span>
                <span className="block text-sm text-mist/60">
                  {EVENT_KINDS[e.kind]}{e.coachName ? ` with ${e.coachName}` : ''} · {dayOf(e.startsAt)} · {timeOf(e.startsAt)} to {timeOf(e.endsAt)} · {e.fee > 0 ? `${rupees(e.fee)} entry` : 'free'}
                </span>
              </span>
              <span className="text-sm text-mist/70">
                {e.status === 'DONE' ? <span className="text-lime">Finished</span> : `${e.taken}/${e.capacity} signed up · ${e.checkedIn} here${e.fee > 0 && e.paidOnline > 0 ? ` · ${e.paidOnline} paid online` : ''}`}
              </span>
            </button>
            {open === e.id && <Manage event={e} admin={admin} />}
          </li>
        ))}
      </ul>
      <div className="h-16" />
    </main>
  )
}

function Manage({ event, admin }: { event: DeskEvent; admin: boolean }) {
  const queries = useQueryClient()
  const entries = useQuery({ queryKey: ['event-entries', event.id], queryFn: () => api<EventEntry[]>(`/staff/events/${event.id}/entries`) })
  const [places, setPlaces] = useState<(string | '')[]>(['', '', ''])
  const [message, setMessage] = useState<string | null>(null)
  const done = event.status === 'DONE'

  const refresh = () => {
    queries.invalidateQueries({ queryKey: ['event-entries', event.id] })
    queries.invalidateQueries({ queryKey: ['desk-events'] })
    queries.invalidateQueries({ queryKey: ['events'] })
  }
  const checkIn = useMutation({
    mutationFn: ({ id, here }: { id: string; here: boolean }) => post(`/staff/events/entries/${id}/check-in`, { here }),
    onSuccess: refresh,
  })
  const finish = useMutation({
    mutationFn: () => {
      const map: Record<string, number> = {}
      places.forEach((id, i) => { if (id) map[id] = i + 1 })
      return post<{ dinksPaid: number }>(`/staff/events/${event.id}/finish`, { places: map })
    },
    onSuccess: (r) => {
      setMessage(`Done. ${r.dinksPaid.toLocaleString('en-IN')} Dinks paid out.`)
      refresh()
    },
    onError: (e) => setMessage(e instanceof ApiError ? e.message : 'Could not finish. Please try again.'),
  })
  const cancelEvent = useMutation({
    mutationFn: () => patch(`/admin/events/${event.id}`, { cancel: true }),
    onSuccess: refresh,
    onError: (e) => setMessage(e instanceof ApiError ? e.message : 'Could not cancel. Please try again.'),
  })

  const here = entries.data?.filter((x) => x.status === 'CHECKED_IN') ?? []
  const started = Date.now() >= Date.parse(event.startsAt)

  return (
    <div className="border-t border-white/8 p-4">
      {entries.isLoading && <p className="text-sm text-mist/50">Loading sign-ups…</p>}
      {entries.data && entries.data.length === 0 && <p className="text-sm text-mist/55">Nobody has signed up yet.</p>}
      {entries.data && entries.data.length > 0 && (
        <ul className="divide-y divide-white/8 rounded-xl border border-white/8">
          {entries.data.map((x) => (
            <li key={x.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{x.name ?? 'Player'} {x.place && <span className="text-lime">· {PLACE[x.place - 1]}</span>}</span>
                <span className="block text-xs text-mist/50">
                  {x.phone}
                  {x.paidOnline && <span className="ml-2 text-lime">Paid online</span>}
                </span>
              </span>
              {done ? (
                <span className="text-xs text-mist/55">{x.status === 'CHECKED_IN' ? 'Played' : 'Didn’t come'}</span>
              ) : (
                <button
                  onClick={() => checkIn.mutate({ id: x.id, here: x.status !== 'CHECKED_IN' })}
                  disabled={checkIn.isPending}
                  aria-pressed={x.status === 'CHECKED_IN'}
                  className={`club-press rounded-full px-3 py-1.5 text-xs font-semibold ${x.status === 'CHECKED_IN' ? 'bg-lime text-night' : 'border border-white/15 text-mist/70'}`}
                >
                  {x.status === 'CHECKED_IN' ? 'Here ✓' : 'Check in'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!done && (
        <div className="mt-4 rounded-xl bg-white/[0.03] p-3">
          <p className="text-sm font-semibold">Results</p>
          <p className="mt-0.5 text-xs text-mist/55">
            {started ? 'Pick the podium from the people checked in (leave empty for a social), then finish to pay the Dinks.' : 'Results can be recorded once the event starts.'}
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <label key={i} className="text-xs text-mist/60">
                {PLACE[i]}
                <select className="club-field club-select mt-1 w-full py-2 text-sm" value={places[i]} disabled={!started}
                  onChange={(ev) => setPlaces((p) => p.map((v, j) => (j === i ? ev.target.value : v)))}>
                  <option value="">Nobody</option>
                  {here.map((x) => (
                    <option key={x.id} value={x.id} disabled={places.includes(x.id) && places[i] !== x.id}>{x.name}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              onClick={() => window.confirm(`Finish ${event.title} and pay the Dinks to ${here.length} ${here.length === 1 ? 'player' : 'players'}? This can't be undone.`) && finish.mutate()}
              disabled={!started || finish.isPending}
              className="club-press rounded-full bg-lime px-4 py-2 text-sm font-semibold text-night disabled:opacity-40"
            >
              {finish.isPending ? 'Finishing…' : 'Finish and pay Dinks'}
            </button>
            {admin && (
              <button
                onClick={() => window.confirm(`Cancel ${event.title}? Everyone signed up will see it's off.`) && cancelEvent.mutate()}
                className="text-sm text-mist/55 underline underline-offset-4 hover:text-coral"
              >
                Cancel event
              </button>
            )}
          </div>
        </div>
      )}
      {message && <p className="mt-3 text-sm text-lime" role="status">{message}</p>}
    </div>
  )
}

/** "18:00" to "19:00": a lesson's usual length. */
function hourAfter(start: string) {
  const [h, m] = start.split(':').map(Number)
  return `${String(Math.min(h + 1, 23)).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function NewEvent({ onDone }: { onDone: (id?: string) => void }) {
  const [f, setF] = useState({
    title: '', kind: 'TOURNAMENT' as EventKind, description: '', day: addDays(todayIso(), 7), start: '18:00', end: '21:00',
    capacity: '16', fee: '300', playChips: '50', firstChips: '300', secondChips: '200', thirdChips: '100', coachId: '',
  })
  const coaches = useQuery({ queryKey: ['admin-coaches'], queryFn: () => api<Coach[]>('/admin/coaches') })
  const coaching = f.kind === 'LESSON' || f.kind === 'CLINIC'
  const [error, setError] = useState<string | null>(null)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }))
  const create = useMutation({
    mutationFn: () => post<{ id: string }>('/admin/events', {
      title: f.title, kind: f.kind, description: f.description, startsAt: at(f.day, f.start), endsAt: at(f.day, f.end),
      capacity: Number(f.capacity), fee: Number(f.fee || 0), playChips: Number(f.playChips || 0),
      firstChips: Number(f.firstChips || 0), secondChips: Number(f.secondChips || 0), thirdChips: Number(f.thirdChips || 0),
      coachId: coaching && f.coachId ? f.coachId : undefined,
    }),
    onSuccess: (r) => onDone(r.id),
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not create the event. Please try again.'),
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (f.title.trim().length < 3) return setError('Give the event a title.')
    if (f.kind === 'LESSON' && !f.coachId) return setError('Pick the coach for this session.')
    create.mutate()
  }
  const num = (k: keyof typeof f, label: string, prefix?: string) => (
    <label className="text-xs text-mist/60">
      {label}
      <div className="club-field mt-1 flex items-center gap-1 py-0">
        {prefix && <span className="text-mist/50">{prefix}</span>}
        <input inputMode="numeric" className="w-full min-w-0 appearance-none border-0 bg-transparent p-0 py-2.5 text-sm text-cream outline-none"
          value={f[k]} onChange={(e) => setF((s) => ({ ...s, [k]: e.target.value.replace(/\D/g, '').slice(0, 6) }))} />
      </div>
    </label>
  )

  return (
    <form onSubmit={submit} noValidate className="mt-6 space-y-3 rounded-3xl border border-lime/25 bg-[#120c25] p-5">
      <p className="font-display font-bold">New event</p>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <label className="text-xs text-mist/60">Title
          <input className="club-field mt-1 w-full py-2.5 text-sm" maxLength={80} placeholder="Saturday Smash" value={f.title} onChange={set('title')} />
        </label>
        <label className="text-xs text-mist/60">Type
          <select className="club-field club-select mt-1 w-full py-2.5 text-sm" value={f.kind}
            onChange={(e) => {
              const kind = e.target.value as EventKind
              // A coaching session: one spot (a private lesson) and no podium, unless changed.
              setF((s) => kind === 'LESSON'
                ? { ...s, kind, capacity: '1', fee: '1000', end: hourAfter(s.start), playChips: '0', firstChips: '0', secondChips: '0', thirdChips: '0' }
                : { ...s, kind })
            }}>
            {(Object.keys(EVENT_KINDS) as EventKind[]).map((k) => <option key={k} value={k}>{EVENT_KINDS[k]}</option>)}
          </select>
        </label>
      </div>
      {coaching && (
        <label className="block text-xs text-mist/60">Coach {f.kind === 'CLINIC' && <span className="text-mist/40">(optional)</span>}
          <select className="club-field club-select mt-1 w-full py-2.5 text-sm" value={f.coachId} onChange={set('coachId')}>
            <option value="">{coaches.data?.length ? 'Pick a coach' : 'Add coaches in Admin, Packs and coaching'}</option>
            {coaches.data?.filter((c) => c.active).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      )}
      <label className="block text-xs text-mist/60">What it is <span className="text-mist/40">(optional)</span>
        <textarea className="club-field mt-1 w-full py-2.5 text-sm" rows={2} maxLength={600} placeholder="Doubles, round robin then knockouts. All levels." value={f.description} onChange={set('description')} />
      </label>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="text-xs text-mist/60">Date
          <input type="date" className="club-field mt-1 w-full py-2.5 text-sm" value={f.day} onChange={set('day')} />
        </label>
        <label className="text-xs text-mist/60">Starts
          <input type="time" className="club-field mt-1 w-full py-2.5 text-sm" value={f.start} onChange={set('start')} />
        </label>
        <label className="text-xs text-mist/60">Ends
          <input type="time" className="club-field mt-1 w-full py-2.5 text-sm" value={f.end} onChange={set('end')} />
        </label>
        {num('capacity', 'Spots')}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {num('fee', 'Entry fee', '₹')}
        {num('playChips', 'Dinks for playing')}
        {num('firstChips', '1st place Dinks')}
        {num('secondChips', '2nd place Dinks')}
        {num('thirdChips', '3rd place Dinks')}
      </div>
      {error && <p className="text-sm text-coral" role="alert">{error}</p>}
      <div className="flex gap-3">
        <button disabled={create.isPending} className="club-press rounded-full bg-lime px-5 py-2 text-sm font-semibold text-night disabled:opacity-50">
          {create.isPending ? 'Creating…' : 'Create event'}
        </button>
        <button type="button" onClick={() => onDone()} className="text-sm text-mist/60">Cancel</button>
      </div>
    </form>
  )
}
