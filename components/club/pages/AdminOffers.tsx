'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent } from 'react'
import { ApiError, api, patch, post, put, type Business, type HappyHour, type WinBackView } from '@/lib/club/api'
import { lastDays } from '@/lib/club/range'
import { clock } from '@/lib/club/time'
import { daysText } from '@/components/club/HappyHourCard'

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const hh = (h: number) => `${String(h).padStart(2, '0')}:00`

interface Quiet {
  days: number
  start: number
  end: number
  fill: number
  label: string
}

/** The quietest 3-hour stretch on weekdays and on weekends, from the last 30 days of bookings. */
function quietest(slots: Business['occupancy']['slots']): Quiet[] {
  const out: Quiet[] = []
  for (const [days, label, weekdays] of [[31, 'Weekdays', [1, 2, 3, 4, 5]], [96, 'Weekends', [6, 7]]] as const) {
    const byHour = new Map<number, { booked: number; open: number }>()
    for (const s of slots.filter((x) => (weekdays as readonly number[]).includes(x.weekday) && x.open > 0)) {
      const v = byHour.get(s.hour) ?? { booked: 0, open: 0 }
      byHour.set(s.hour, { booked: v.booked + s.booked, open: v.open + s.open })
    }
    let best: Quiet | null = null
    for (const h of byHour.keys()) {
      const run = [h, h + 1, h + 2].map((x) => byHour.get(x))
      if (run.some((r) => !r)) continue
      const booked = run.reduce((a, r) => a + r!.booked, 0)
      const open = run.reduce((a, r) => a + r!.open, 0)
      const fill = open ? booked / open : 1
      if (!best || fill < best.fill) best = { days, start: h, end: h + 3, fill, label }
    }
    if (best) out.push(best)
  }
  return out
}

/**
 * Filling the quiet hours: happy hours (a discount on courts booked in the
 * app, extra Dinks for games played then, or both), and win-back gifts for
 * members who haven't played in a while.
 */
export function AdminOffers() {
  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Happy hours and win-back</h1>
      <p className="mt-1 text-sm text-mist/55">Fill the quiet hours, and bring back members who haven&apos;t played in a while.</p>
      <HappyHours />
      <WinBack />
      <div className="h-16" />
    </main>
  )
}

function HappyHours() {
  const queries = useQueryClient()
  const list = useQuery({ queryKey: ['admin-happy-hours'], queryFn: () => api<HappyHour[]>('/admin/happy-hours') })
  const range = lastDays(30)
  const biz = useQuery({ queryKey: ['business', range.query], queryFn: () => api<Business>(`/admin/insights/business?${range.query}`) })
  const quiet = biz.data ? quietest(biz.data.occupancy.slots) : []
  const [f, setF] = useState({ name: '', days: 31, start: '14:00', end: '17:00', discount: '20', mult: '1', from: '', to: '' })
  const [error, setError] = useState<string | null>(null)
  const refresh = () => {
    queries.invalidateQueries({ queryKey: ['admin-happy-hours'] })
    queries.invalidateQueries({ queryKey: ['happy-hours'] })
    queries.invalidateQueries({ queryKey: ['availability'] })
  }
  const fail = (e: unknown) => setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.')
  const add = useMutation({
    mutationFn: () => post('/admin/happy-hours', {
      name: f.name, days: f.days, start: f.start, end: f.end, discountPercent: Number(f.discount || 0),
      dinksMultiplier: Number(f.mult), startsOn: f.from || null, endsOn: f.to || null,
    }),
    onSuccess: () => {
      setF({ ...f, name: '' })
      refresh()
    },
    onError: fail,
  })
  const toggle = useMutation({ mutationFn: (h: HappyHour) => patch(`/admin/happy-hours/${h.id}`, { active: !h.active }), onSuccess: refresh, onError: fail })
  const remove = useMutation({ mutationFn: (id: string) => api(`/admin/happy-hours/${id}`, { method: 'DELETE' }), onSuccess: refresh, onError: fail })

  function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!f.name.trim()) return setError('Give it a name, for example "Afternoon happy hour".')
    if (f.days === 0) return setError('Pick at least one day.')
    if (f.end <= f.start) return setError('It has to end after it starts.')
    if (Number(f.discount || 0) === 0 && Number(f.mult) <= 1) return setError('Give it a discount, extra Dinks, or both.')
    add.mutate()
  }

  return (
    <section className="mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
      <div>
        <h2 className="font-display text-lg font-bold">Happy hours</h2>
        <p className="text-sm text-mist/55">Courts booked in the app in these hours cost less, games played then earn more Dinks, or both. Players see them on Book a court and their home page.</p>

        {quiet.length > 0 && (
          <div className="mt-4 rounded-2xl border border-amber-200/25 bg-amber-200/[0.05] p-4 text-sm">
            <p className="font-semibold text-amber-200">Your quietest hours, last 30 days</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {quiet.map((q) => (
                <button key={q.label} type="button"
                  onClick={() => setF({ ...f, name: `${q.label} happy hour`, days: q.days, start: hh(q.start), end: hh(q.end) })}
                  className="rounded-full border border-amber-200/30 px-3 py-1.5 text-xs font-semibold text-cream hover:border-amber-200">
                  {q.label}, {clock(hh(q.start))} to {clock(hh(q.end))}: {Math.round(q.fill * 100)}% booked. Use this
                </button>
              ))}
            </div>
          </div>
        )}

        <ul className="mt-4 space-y-2">
          {list.data?.map((h) => (
            <li key={h.id} className={`flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${h.active ? 'border-lime/25 bg-lime/[0.04]' : 'border-white/10 opacity-60'}`}>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-cream">{h.name} <span className="text-lime">· {h.offer}</span></span>
                <span className="block text-xs text-mist/55">
                  {daysText(h.days)}, {clock(h.start)} to {clock(h.end)}
                  {h.startsOn || h.endsOn ? ` · ${h.startsOn ?? 'now'} to ${h.endsOn ?? 'no end'}` : ''}
                </span>
              </span>
              <button type="button" onClick={() => toggle.mutate(h)} className={`rounded-full px-3 py-1 text-xs font-semibold ${h.active ? 'bg-lime/15 text-lime' : 'bg-white/10 text-mist/70'}`}>
                {h.active ? 'On' : 'Off'}
              </button>
              <button type="button" onClick={() => window.confirm(`Delete "${h.name}"?`) && remove.mutate(h.id)} className="text-xs text-mist/45 hover:text-coral">Delete</button>
            </li>
          ))}
          {list.data?.length === 0 && <li className="text-sm text-mist/50">No happy hours yet.</li>}
        </ul>
      </div>

      <form onSubmit={submit} noValidate className="mt-6 space-y-3 rounded-3xl border border-white/10 bg-[#120c25] p-5 lg:mt-0">
        <p className="font-display font-bold">New happy hour</p>
        <input className="club-field w-full" maxLength={60} placeholder="Afternoon happy hour" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Name" />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Days">
          {DAY_NAMES.map((d, i) => {
            const on = (f.days & (1 << i)) !== 0
            return (
              <button key={d} type="button" aria-pressed={on} onClick={() => setF({ ...f, days: f.days ^ (1 << i) })}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${on ? 'bg-lime text-night' : 'bg-white/[0.06] text-mist/65'}`}>{d}</button>
            )
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-mist/60">From
            <input type="time" step={3600} className="club-field mt-1 w-full" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
          </label>
          <label className="text-xs text-mist/60">To
            <input type="time" step={3600} className="club-field mt-1 w-full" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-mist/60">Discount on courts
            <div className="club-field mt-1 flex items-center gap-1 py-0">
              <input inputMode="numeric" className="w-full min-w-0 appearance-none border-0 bg-transparent p-0 py-3 text-cream outline-none"
                value={f.discount} onChange={(e) => setF({ ...f, discount: e.target.value.replace(/\D/g, '').slice(0, 2) })} />
              <span className="text-mist/50">%</span>
            </div>
          </label>
          <label className="text-xs text-mist/60">Dinks for the game
            <select className="club-field club-select mt-1 w-full" value={f.mult} onChange={(e) => setF({ ...f, mult: e.target.value })}>
              <option value="1">As usual</option>
              <option value="1.5">1.5x</option>
              <option value="2">Double</option>
              <option value="3">Triple</option>
            </select>
          </label>
        </div>
        <details className="text-xs text-mist/60">
          <summary className="cursor-pointer">Only for some dates (optional)</summary>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label>First day<input type="date" className="club-field mt-1 w-full" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></label>
            <label>Last day<input type="date" className="club-field mt-1 w-full" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></label>
          </div>
        </details>
        {error && <p className="text-sm text-coral" role="alert">{error}</p>}
        <button disabled={add.isPending} className="club-press w-full rounded-xl bg-lime py-3 font-semibold text-night disabled:opacity-50">
          {add.isPending ? 'Saving…' : 'Start this happy hour'}
        </button>
      </form>
    </section>
  )
}

function WinBack() {
  const queries = useQueryClient()
  const q = useQuery({ queryKey: ['winback'], queryFn: () => api<WinBackView>('/admin/winback') })
  const [draft, setDraft] = useState<WinBackView['settings'] | null>(null)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  useEffect(() => {
    if (q.data && !draft) setDraft(q.data.settings)
  }, [q.data, draft])
  const save = useMutation({
    mutationFn: (s: WinBackView['settings']) => put<WinBackView>('/admin/winback', s),
    onSuccess: (v) => {
      queries.setQueryData(['winback'], v)
      setDraft(v.settings)
      setNote({ ok: true, text: v.settings.enabled ? 'Saved. Gifts go out every morning at 11:30.' : 'Saved. Win-back is off.' })
    },
    onError: (e) => setNote({ ok: false, text: e instanceof ApiError ? e.message : 'Could not save.' }),
  })
  const runNow = useMutation({
    mutationFn: () => post<{ sent: number }>('/admin/winback/run'),
    onSuccess: (r) => {
      queries.invalidateQueries({ queryKey: ['winback'] })
      setNote({ ok: true, text: `Sent to ${r.sent} ${r.sent === 1 ? 'member' : 'members'}.` })
    },
  })
  if (!q.data || !draft) return null
  const r = q.data.results
  const num = (k: 'afterDays' | 'dinks' | 'everyDays', label: string, suffix: string) => (
    <label className="text-xs text-mist/60">{label}
      <div className="club-field mt-1 flex items-center gap-1 py-0">
        <input inputMode="numeric" className="w-full min-w-0 appearance-none border-0 bg-transparent p-0 py-3 text-cream outline-none"
          value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: Number(e.target.value.replace(/\D/g, '').slice(0, 4)) || 0 })} />
        <span className="shrink-0 text-mist/50">{suffix}</span>
      </div>
    </label>
  )

  return (
    <section className="mt-12 border-t border-white/10 pt-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold">Win-back</h2>
          <p className="text-sm text-mist/55">
            Every morning, members who&apos;ve played before but not lately get Dinks and a &quot;we miss you&quot; message. Only those who said yes to club news, and nobody with a game already booked.
          </p>
        </div>
        <button type="button" role="switch" aria-checked={draft.enabled} onClick={() => save.mutate({ ...draft, enabled: !draft.enabled })}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${draft.enabled ? 'bg-lime' : 'bg-white/15'}`}>
          <span className={`absolute top-1 size-6 rounded-full transition-all ${draft.enabled ? 'left-7 bg-night' : 'left-1 bg-cream'}`} />
          <span className="sr-only">Win-back on</span>
        </button>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-3xl border border-white/10 bg-[#120c25] p-5">
          <div className="grid grid-cols-3 gap-2">
            {num('afterDays', 'Not played for', 'days')}
            {num('dinks', 'Gift', 'Dinks')}
            {num('everyDays', 'At most every', 'days')}
          </div>
          <p className="text-xs text-mist/50">
            {r.waiting} {r.waiting === 1 ? 'member is' : 'members are'} due one now.
          </p>
          {note && <p className={`text-sm ${note.ok ? 'text-lime' : 'text-coral'}`} role="status">{note.text}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={save.isPending} onClick={() => save.mutate(draft)}
              className="club-press rounded-xl bg-lime px-4 py-2.5 text-sm font-semibold text-night disabled:opacity-50">Save</button>
            {draft.enabled && r.waiting > 0 && (
              <button type="button" disabled={runNow.isPending}
                onClick={() => window.confirm(`Send ${draft.dinks} Dinks and a message to ${r.waiting} ${r.waiting === 1 ? 'member' : 'members'} now?`) && runNow.mutate()}
                className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold disabled:opacity-50">
                Send today&apos;s now
              </button>
            )}
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl border border-white/10 bg-[#120c25] p-4">
            <dt className="text-xs text-mist/55">Sent, last 90 days</dt>
            <dd className="mt-1 font-display text-2xl font-extrabold">{r.sent}</dd>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#120c25] p-4">
            <dt className="text-xs text-mist/55">Came back</dt>
            <dd className="mt-1 font-display text-2xl font-extrabold text-lime">{r.cameBack}</dd>
            <dd className="text-xs text-mist/50">{r.sent ? `${Math.round((r.cameBack / r.sent) * 100)}%` : ''}</dd>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#120c25] p-4">
            <dt className="text-xs text-mist/55">Dinks given</dt>
            <dd className="mt-1 font-display text-2xl font-extrabold">{r.dinksGiven.toLocaleString('en-IN')}</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
