'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError, api, countOf, patch, post, type AdminChallenge, type ChallengeKind } from '@/lib/club/api'
import { todayIso } from '@/lib/club/time'

const KINDS: [ChallengeKind, string][] = [
  ['GAMES', 'Games played'],
  ['CAFE_ORDERS', 'Café orders'],
  ['EVENTS', 'Events played'],
]

const dayName = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** The last day of the month a date is in. */
function monthEnd(iso: string) {
  const [y, m] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)
}

const STATE_LOOK = {
  ON: ['On now', 'bg-lime/15 text-lime'],
  UPCOMING: ['Coming up', 'bg-lilac/15 text-lilac'],
  ENDED: ['Ended', 'bg-white/[0.07] text-mist/60'],
} as const

/**
 * Challenges like "play 6 games in December": set one up, see how many
 * players finished it and how many are on their way. Once a challenge has
 * started its target and reward stay as they are, so cancelling is the only
 * change offered here.
 */
export function AdminChallenges() {
  const queries = useQueryClient()
  const list = useQuery({ queryKey: ['admin-challenges'], queryFn: () => api<AdminChallenge[]>('/admin/challenges') })
  const today = todayIso()

  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<ChallengeKind>('GAMES')
  const [target, setTarget] = useState('6')
  const [reward, setReward] = useState('300')
  const [startsOn, setStartsOn] = useState(today)
  const [endsOn, setEndsOn] = useState(monthEnd(today))
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)

  const refresh = () => queries.invalidateQueries({ queryKey: ['admin-challenges'] })
  const add = useMutation({
    mutationFn: () =>
      post('/admin/challenges', { title, kind, target: Number(target), reward: Number(reward), startsOn, endsOn, description }),
    onSuccess: () => {
      setTitle('')
      setDescription('')
      refresh()
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not save. Please try again.'),
  })
  const cancel = useMutation({
    mutationFn: (id: string) => patch(`/admin/challenges/${id}`, { cancel: true }),
    onSuccess: refresh,
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!title.trim()) return setError('Give it a title, for example "Play 6 in December".')
    if (!(Number(target) >= 1)) return setError('Set a target of at least 1.')
    if (!(Number(reward) >= 1)) return setError('Set a reward of at least 1 Dink.')
    if (!startsOn || !endsOn) return setError('Pick the start and end dates.')
    if (endsOn < startsOn) return setError('The end date should be on or after the start date.')
    add.mutate()
  }

  const shown = (list.data ?? []).filter((c) => c.status === 'ACTIVE')

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Challenges</h1>
      <p className="mt-1 text-sm text-mist/55">
        A target for a set of dates. Players see their progress on the club home page, and the Dinks are paid once they hit it.
      </p>

      <div className="mt-6 lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <form onSubmit={submit} noValidate className="space-y-4 rounded-3xl border border-white/10 bg-[#120c25] p-5 lg:sticky lg:top-8">
          <p className="font-display font-bold">New challenge</p>
          <label className="block">
            <span className="text-sm font-semibold text-mist/70">Title</span>
            <input className="club-field mt-2 w-full" maxLength={80} placeholder="Play 6 in December" value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-mist/70">What counts</span>
            <select className="club-field club-select mt-2 w-full" value={kind} onChange={(e) => setKind(e.target.value as ChallengeKind)}>
              {KINDS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-sm font-semibold text-mist/70">Target</span>
              <input className="club-field mt-2 w-full" inputMode="numeric" value={target} onChange={(e) => setTarget(e.target.value.replace(/\D/g, '').slice(0, 3))} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-mist/70">Reward (Dinks)</span>
              <input className="club-field mt-2 w-full" inputMode="numeric" value={reward} onChange={(e) => setReward(e.target.value.replace(/\D/g, '').slice(0, 4))} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-sm font-semibold text-mist/70">Starts</span>
              <input type="date" className="club-field mt-2 w-full" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-mist/70">Ends</span>
              <input type="date" className="club-field mt-2 w-full" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
            </label>
          </div>
          <label className="block">
            <span className="text-sm font-semibold text-mist/70">A line for players <span className="font-normal text-mist/45">(optional)</span></span>
            <input className="club-field mt-2 w-full" maxLength={400} placeholder="Six games before the new year and the Dinks are yours." value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          {Number(target) >= 1 && (
            <p className="text-sm text-mist/60">
              Players who reach {countOf(kind, Number(target))} get {Number(reward) || 0} Dinks.
            </p>
          )}
          {error && <p className="text-sm text-coral" role="alert">{error}</p>}
          <button disabled={add.isPending} className="club-press w-full rounded-xl bg-lime py-3 font-semibold text-night disabled:opacity-50">
            {add.isPending ? 'Saving…' : 'Start this challenge'}
          </button>
        </form>

        <div className="mt-8 lg:mt-0">
          {list.isLoading && <p className="text-mist/50">Loading…</p>}
          {list.data && shown.length === 0 && (
            <p className="rounded-3xl border border-white/10 bg-[#120c25] p-6 text-mist/60">
              No challenges yet. A monthly games target is a good first one.
            </p>
          )}
          <ul className="space-y-3">
            {shown.map((c) => {
              const [label, look] = STATE_LOOK[c.state]
              return (
                <li key={c.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${look}`}>{label}</span>
                      <p className="mt-2 font-display font-bold text-cream">{c.title}</p>
                      <p className="text-sm text-mist/60">
                        {countOf(c.kind, c.target)} for {c.reward} Dinks · {dayName(c.startsOn)} to {dayName(c.endsOn)}
                      </p>
                    </div>
                    {c.state !== 'ENDED' && (
                      <button
                        type="button"
                        disabled={cancel.isPending}
                        onClick={() => window.confirm(`Cancel "${c.title}"? Nobody else will get its Dinks. Dinks already paid stay paid.`) && cancel.mutate(c.id)}
                        className="rounded-lg px-2 py-1 text-xs text-mist/50 hover:bg-white/5 hover:text-coral"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  {c.state !== 'UPCOMING' && (
                    <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-white/[0.04] p-2">
                        <dt className="text-[11px] text-mist/55">Finished</dt>
                        <dd className="font-display text-lg font-bold tabular-nums text-lime">{c.finished}</dd>
                      </div>
                      <div className="rounded-xl bg-white/[0.04] p-2">
                        <dt className="text-[11px] text-mist/55">On their way</dt>
                        <dd className="font-display text-lg font-bold tabular-nums">{c.started}</dd>
                      </div>
                      <div className="rounded-xl bg-white/[0.04] p-2">
                        <dt className="text-[11px] text-mist/55">Dinks paid</dt>
                        <dd className="font-display text-lg font-bold tabular-nums">{c.dinksPaid.toLocaleString('en-IN')}</dd>
                      </div>
                    </dl>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      <div className="h-16" />
    </main>
  )
}
