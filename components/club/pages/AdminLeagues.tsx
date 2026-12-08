'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import {
  ApiError, LEVEL_NAMES, api, patch, post,
  type GameLevel, type League, type LeagueDetail, type LeagueFormat, type LeagueMatch, type LeaguePlay,
} from '@/lib/club/api'
import { dayOf, todayIso } from '@/lib/club/time'
import { ScoreForm, leagueKind, leagueRewards, leagueWhen } from '@/components/club/pages/Leagues'

const oops = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Please try again.')

const STATUS_LOOK: Record<string, string> = {
  RUNNING: 'bg-lime text-night',
  OPEN: 'bg-lilac/20 text-lilac',
  DONE: 'bg-white/10 text-mist/60',
  CANCELLED: 'bg-white/10 text-mist/45',
}
const STATUS_NAME: Record<string, string> = { RUNNING: 'Running', OPEN: 'Sign-ups', DONE: 'Finished', CANCELLED: 'Called off' }

/** Ladders and leagues for the admin: set them up, start and finish seasons, pay prizes, settle scores. */
export function AdminLeagues() {
  const list = useQuery({ queryKey: ['admin-leagues'], queryFn: () => api<League[]>('/admin/leagues') })
  const [open, setOpen] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Leagues and ladders</h1>
          <p className="mt-1 text-sm text-mist/55">Players enter their own scores and the other side confirms. Disputes come to you.</p>
        </div>
        {!creating && <button type="button" onClick={() => { setCreating(true); setOpen(null) }} className="club-press rounded-full bg-lime px-5 py-2.5 text-sm font-bold text-night">+ New ladder or league</button>}
      </div>

      {creating && <LeagueForm onDone={(id) => { setCreating(false); if (id) setOpen(id) }} />}

      <ul className="mt-6 grid gap-3 md:grid-cols-2">
        {list.data?.map((l) => (
          <li key={l.id}>
            <button type="button" onClick={() => { setOpen(open === l.id ? null : l.id); setCreating(false) }}
              className={`block w-full rounded-2xl border p-4 text-left transition ${open === l.id ? 'border-lime/60 bg-lime/[0.06]' : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${STATUS_LOOK[l.status]}`}>{STATUS_NAME[l.status]}</span>
                {l.disputed > 0 && <span className="rounded-full bg-coral/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-coral">{l.disputed} to sort out</span>}
              </div>
              <p className="mt-2 font-display text-lg font-bold">{l.name}</p>
              <p className="text-sm text-mist/60">{leagueKind(l)} · {l.sides} {l.play === 'DOUBLES' ? 'pairs' : 'players'} · {leagueWhen(l)}</p>
            </button>
          </li>
        ))}
        {list.data?.length === 0 && !creating && <li className="text-mist/55">None yet. A ladder is the easiest start: it runs on its own.</li>}
      </ul>

      {open && <Manage id={open} onClose={() => setOpen(null)} />}
      <div className="h-16" />
    </main>
  )
}

type FormState = {
  name: string; format: LeagueFormat; play: LeaguePlay; description: string; level: GameLevel; entryFee: string; maxSides: string
  startsOn: string; weeks: string; challengeRange: string; playDays: string; matchChips: string; winChips: string
  firstChips: string; secondChips: string; thirdChips: string
}

const fromLeague = (l: League): FormState => ({
  name: l.name, format: l.format, play: l.play, description: l.description ?? '', level: l.level, entryFee: String(l.entryFee || ''),
  maxSides: String(l.maxSides), startsOn: l.startsOn, weeks: String(l.weeks ?? 6), challengeRange: String(l.challengeRange),
  playDays: String(l.playDays), matchChips: String(l.matchChips), winChips: String(l.winChips), firstChips: String(l.firstChips),
  secondChips: String(l.secondChips), thirdChips: String(l.thirdChips),
})

const BLANK: FormState = {
  name: '', format: 'LADDER', play: 'DOUBLES', description: '', level: 'ANY', entryFee: '', maxSides: '30', startsOn: todayIso(), weeks: '6',
  challengeRange: '3', playDays: '7', matchChips: '10', winChips: '10', firstChips: '300', secondChips: '200', thirdChips: '100',
}

function LeagueForm({ league, onDone }: { league?: League; onDone: (id?: string) => void }) {
  const queries = useQueryClient()
  const [f, setF] = useState<FormState>(league ? fromLeague(league) : BLANK)
  const [error, setError] = useState<string | null>(null)
  const num = (v: string) => (v === '' ? 0 : Number(v))
  const save = useMutation({
    mutationFn: async () => {
      const body = {
        name: f.name, format: f.format, play: f.play, description: f.description, level: f.level, entryFee: num(f.entryFee),
        maxSides: num(f.maxSides), startsOn: f.startsOn, weeks: f.format === 'LEAGUE' ? num(f.weeks) : null,
        challengeRange: num(f.challengeRange), playDays: num(f.playDays), matchChips: num(f.matchChips), winChips: num(f.winChips),
        firstChips: num(f.firstChips), secondChips: num(f.secondChips), thirdChips: num(f.thirdChips),
      }
      if (league) {
        await patch(`/admin/leagues/${league.id}`, body)
        return league.id
      }
      return (await post<{ id: string }>('/admin/leagues', body)).id
    },
    onSuccess: (id) => {
      queries.invalidateQueries({ queryKey: ['admin-leagues'] })
      queries.invalidateQueries({ queryKey: ['admin-league'] })
      onDone(id)
    },
    onError: (e) => setError(oops(e)),
  })
  const digits = (k: keyof FormState, max = 5) => ({
    value: f[k], inputMode: 'numeric' as const, className: 'club-field mt-1 w-full',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value.replace(/\D/g, '').slice(0, max) }),
  })
  const ladder = f.format === 'LADDER'
  const fixed = Boolean(league)
  const started = league && league.status !== 'OPEN' && league.format === 'LEAGUE'

  function submit(ev: FormEvent) {
    ev.preventDefault()
    setError(null)
    if (!f.name.trim()) return setError('Give it a name.')
    save.mutate()
  }

  const chip = (on: boolean) => `club-tab rounded-full px-4 py-1.5 text-sm font-semibold ${on ? 'bg-lime text-night' : 'bg-white/[0.06] text-mist/70'} disabled:opacity-60`

  return (
    <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-3xl border border-white/10 bg-[#120c25] p-5 lg:p-6">
      <p className="font-display text-lg font-bold">{league ? 'Edit' : 'New ladder or league'}</p>
      <div className="flex flex-wrap gap-2">
        {(['LADDER', 'LEAGUE'] as const).map((x) => (
          <button key={x} type="button" disabled={fixed} aria-pressed={f.format === x}
            onClick={() => setF({ ...f, format: x, maxSides: x === 'LADDER' ? '30' : '8' })} className={chip(f.format === x)}>
            {x === 'LADDER' ? 'Ladder' : 'League'}
          </button>
        ))}
        <span className="w-2" />
        {(['DOUBLES', 'SINGLES'] as const).map((x) => (
          <button key={x} type="button" disabled={fixed} aria-pressed={f.play === x} onClick={() => setF({ ...f, play: x })} className={chip(f.play === x)}>
            {x === 'DOUBLES' ? 'Doubles' : 'Singles'}
          </button>
        ))}
      </div>
      <p className="text-sm text-mist/55">
        {ladder
          ? 'Always on. Players join at the bottom and challenge someone a few places above. A win takes their place. Prizes are paid once a month.'
          : 'A season. Players sign up, you start it, and everyone plays everyone over the weeks you set. Prizes are paid when you finish it.'}
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-xs text-mist/55">Name<input className="club-field mt-1 w-full" maxLength={80} placeholder={ladder ? 'Thursday doubles ladder' : 'Winter doubles league'} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="text-xs text-mist/55">Level
          <select className="club-field club-select mt-1 w-full" value={f.level} onChange={(e) => setF({ ...f, level: e.target.value as GameLevel })}>
            {(Object.keys(LEVEL_NAMES) as GameLevel[]).map((k) => <option key={k} value={k}>{LEVEL_NAMES[k]}</option>)}
          </select>
        </label>
        <label className="text-xs text-mist/55 md:col-span-2">A line for players<input className="club-field mt-1 w-full" maxLength={600} placeholder="Play when it suits you both. Book a court the usual way." value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <label className="text-xs text-mist/55">{ladder ? 'Starts' : 'Season starts'}<input type="date" disabled={Boolean(started)} className="club-field mt-1 w-full" value={f.startsOn} onChange={(e) => setF({ ...f, startsOn: e.target.value })} /></label>
        {!ladder && <label className="text-xs text-mist/55">Weeks<input {...digits('weeks', 2)} disabled={Boolean(started)} /></label>}
        {ladder && <label className="text-xs text-mist/55">Challenge up to (places)<input {...digits('challengeRange', 2)} /></label>}
        {ladder && <label className="text-xs text-mist/55">Days to play a challenge<input {...digits('playDays', 2)} /></label>}
        <label className="text-xs text-mist/55">Most {f.play === 'DOUBLES' ? 'pairs' : 'players'}<input {...digits('maxSides', 2)} /></label>
        <label className="text-xs text-mist/55">Entry fee (₹, 0 for free)<input {...digits('entryFee')} /></label>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-mist/50">Dinks, for each player</p>
        <div className="mt-1 grid grid-cols-2 gap-3 md:grid-cols-5">
          <label className="text-xs text-mist/55">Every match<input {...digits('matchChips', 4)} /></label>
          <label className="text-xs text-mist/55">Extra for a win<input {...digits('winChips', 4)} /></label>
          <label className="text-xs text-mist/55">1st place<input {...digits('firstChips')} /></label>
          <label className="text-xs text-mist/55">2nd place<input {...digits('secondChips')} /></label>
          <label className="text-xs text-mist/55">3rd place<input {...digits('thirdChips')} /></label>
        </div>
      </div>
      {error && <p className="text-sm text-coral" role="alert">{error}</p>}
      <div className="flex gap-2">
        <button disabled={save.isPending} className="club-press rounded-xl bg-lime px-6 py-2.5 font-bold text-night disabled:opacity-50">
          {save.isPending ? 'Saving…' : league ? 'Save changes' : ladder ? 'Open the ladder' : 'Open sign-ups'}
        </button>
        <button type="button" onClick={() => onDone()} className="rounded-xl border border-white/15 px-4 text-sm">Cancel</button>
      </div>
    </form>
  )
}

function Manage({ id, onClose }: { id: string; onClose: () => void }) {
  const queries = useQueryClient()
  const q = useQuery({ queryKey: ['admin-league', id], queryFn: () => api<LeagueDetail>(`/admin/leagues/${id}`) })
  const [editing, setEditing] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const refresh = () => {
    queries.invalidateQueries({ queryKey: ['admin-league', id] })
    queries.invalidateQueries({ queryKey: ['admin-leagues'] })
  }
  const run = useMutation({
    mutationFn: (what: 'start' | 'finish' | 'prizes' | 'cancel') => post<unknown>(`/admin/leagues/${id}/${what}`),
    onSuccess: (res, what) => {
      setError(null)
      if (what === 'start') setNote(`Started. ${(res as { matches: number }).matches} matches are set and the players have their fixtures.`)
      if (what === 'finish' || what === 'prizes') {
        const paid = (res as { place: number; name: string; dinks: number }[]).filter((p) => p.dinks > 0)
        setNote(paid.length ? `Prizes paid: ${paid.map((p) => `${p.place}. ${p.name}, ${p.dinks} Dinks`).join(' · ')}` : what === 'finish' ? 'Finished.' : 'No prizes to pay.')
      }
      if (what === 'cancel') setNote('Called off.')
      refresh()
    },
    onError: (e) => setError(oops(e)),
  })
  const side = useMutation({
    mutationFn: ({ sid, body }: { sid: string; body: { paid?: boolean; remove?: boolean } }) => patch(`/admin/league-sides/${sid}`, body),
    onSuccess: refresh,
    onError: (e) => setError(oops(e)),
  })

  if (!q.data) return <p className="mt-6 text-mist/55">Loading…</p>
  const { league: l, table, matches, sides } = q.data
  const ladder = l.format === 'LADDER'
  const live = l.status === 'RUNNING' || l.status === 'OPEN'
  const attention = matches.filter((m) => m.status === 'DISPUTED' || m.status === 'REPORTED')
  const waiting = matches.filter((m) => m.status === 'SCHEDULED')
  const late = waiting.filter((m) => m.dueOn < todayIso())
  const ask = (what: 'start' | 'finish' | 'prizes' | 'cancel', text: string) => {
    if (window.confirm(text)) run.mutate(what)
  }

  return (
    <section className="mt-6 rounded-3xl border border-lime/30 bg-white/[0.02] p-5 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-lilac">{leagueKind(l)}</p>
          <h2 className="font-display text-2xl font-extrabold">{l.name}</h2>
          <p className="text-sm text-mist/60">{leagueWhen(l)}{leagueRewards(l) ? ` · ${leagueRewards(l)}` : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {live && <button type="button" onClick={() => setEditing(!editing)} className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold">{editing ? 'Close' : 'Edit'}</button>}
          {!ladder && l.status === 'OPEN' && (
            <button type="button" disabled={run.isPending || l.sides < 2} onClick={() => ask('start', `Start ${l.name}? Sign-ups close and everyone gets their fixtures.`)}
              className="club-press rounded-full bg-lime px-4 py-1.5 text-sm font-bold text-night disabled:opacity-50">Start the season</button>
          )}
          {ladder && l.status === 'RUNNING' && (
            <button type="button" disabled={run.isPending} onClick={() => ask('prizes', "Pay this month's prizes to the top 3 as they stand now? Once a month.")}
              className="club-press rounded-full bg-lime px-4 py-1.5 text-sm font-bold text-night">Pay this month&apos;s prizes</button>
          )}
          {l.status === 'RUNNING' && (
            <button type="button" disabled={run.isPending} onClick={() => ask('finish', ladder ? `Close ${l.name}? Waiting challenges are dropped.` : `Finish ${l.name}? Matches not played don't count, and the top 3 get their prizes.`)}
              className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold">{ladder ? 'Close the ladder' : 'Finish and pay prizes'}</button>
          )}
          {live && (
            <button type="button" disabled={run.isPending} onClick={() => ask('cancel', `Call off ${l.name}? No prizes are paid.`)} className="px-2 text-sm text-mist/55 underline">Call off</button>
          )}
          <button type="button" onClick={onClose} aria-label="Close" className="px-2 text-xl text-mist/55">×</button>
        </div>
      </div>
      {note && <p className="mt-3 rounded-xl bg-lime/10 px-4 py-2 text-sm text-lime">{note}</p>}
      {error && <p className="mt-3 text-sm text-coral" role="alert">{error}</p>}
      {editing && <LeagueForm league={l} onDone={() => setEditing(false)} />}

      {attention.length > 0 && (
        <div className="mt-6">
          <h3 className="font-display font-bold">Scores to look at</h3>
          <ul className="mt-2 space-y-2">{attention.map((m) => <AdminMatch key={m.id} m={m} onDone={refresh} />)}</ul>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="font-display font-bold">{ladder ? 'The ladder' : 'The table'}</h3>
          <ol className="mt-2 space-y-1 text-sm">
            {table.map((r) => (
              <li key={r.sideId} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3 py-2">
                <span className="w-6 font-display font-bold tabular-nums">{r.place}</span>
                <span className="min-w-0 flex-1 truncate">{r.name}</span>
                <span className="tabular-nums text-mist/60">{r.won}-{r.lost}</span>
              </li>
            ))}
            {table.length === 0 && <li className="text-mist/50">Nobody yet.</li>}
          </ol>
        </div>
        <div>
          <h3 className="font-display font-bold">Entrants</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {sides.filter((s) => s.status === 'ACTIVE').map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/[0.03] px-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-cream">{s.name}</span>
                  <span className="block text-xs text-mist/50">{s.phones.map((p) => <a key={p} href={`tel:${p}`} className="mr-2 underline">{p}</a>)}</span>
                </span>
                {l.entryFee > 0 && (
                  <button type="button" onClick={() => side.mutate({ sid: s.id, body: { paid: !s.paid } })}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${s.paid ? 'bg-lime/15 text-lime' : 'bg-coral/15 text-coral'}`}>
                    {s.paid ? 'Paid' : 'Not paid'}
                  </button>
                )}
                {live && (
                  <button type="button" onClick={() => { if (window.confirm(`Take ${s.name} out?`)) side.mutate({ sid: s.id, body: { remove: true } }) }}
                    className="text-xs text-mist/50 underline">Take out</button>
                )}
              </li>
            ))}
            {sides.length === 0 && <li className="text-mist/50">Nobody yet.</li>}
          </ul>
        </div>
      </div>

      {l.status === 'RUNNING' && waiting.length > 0 && (
        <details className="mt-6">
          <summary className="cursor-pointer font-display font-bold">
            Matches to play ({waiting.length}{late.length ? `, ${late.length} late` : ''})
          </summary>
          <ul className="mt-2 space-y-2">{waiting.map((m) => <AdminMatch key={m.id} m={m} onDone={refresh} />)}</ul>
        </details>
      )}
    </section>
  )
}

function AdminMatch({ m, onDone }: { m: LeagueMatch; onDone: () => void }) {
  const [scoring, setScoring] = useState(false)
  const late = m.status === 'SCHEDULED' && m.dueOn < todayIso()
  return (
    <li className={`rounded-2xl border p-3 text-sm ${m.status === 'DISPUTED' ? 'border-coral/40 bg-coral/[0.06]' : 'border-white/10 bg-white/[0.03]'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>
          <span className="font-semibold text-cream">{m.nameA}</span> <span className="text-mist/50">v</span> <span className="font-semibold text-cream">{m.nameB}</span>
          <span className="block text-xs text-mist/55">
            {m.status === 'DISPUTED' && `Disputed. They entered ${(m.games ?? '').split(' ').join(', ')}`}
            {m.status === 'REPORTED' && `Waiting to be confirmed: ${(m.games ?? '').split(' ').join(', ')}`}
            {m.status === 'SCHEDULED' && `${m.round ? `Week ${m.round}, ` : ''}by ${dayOf(m.dueOn)}${late ? ', late' : ''}`}
          </span>
        </span>
        {!scoring && <button type="button" onClick={() => setScoring(true)} className="rounded-full bg-lime px-3 py-1 text-xs font-bold text-night">Enter the score</button>}
      </div>
      {scoring && (
        <ScoreForm left={m.nameA} right={m.nameB} onCancel={() => setScoring(false)}
          send={(games) => post(`/admin/league-matches/${m.id}/result`, { games })}
          onSent={() => { setScoring(false); onDone() }} />
      )}
    </li>
  )
}
