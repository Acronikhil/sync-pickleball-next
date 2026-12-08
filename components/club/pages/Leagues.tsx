'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent } from 'react'
import {
  ApiError, LEVEL_NAMES, api, post,
  type League, type LeagueDetail, type LeagueMatch, type LeagueRow,
} from '@/lib/club/api'
import { useLiveEvents } from '@/lib/club/live'
import { Page, PageHeader } from '@/components/club/ui'
import { BallLoader } from '@/components/club/motion'
import { dayOf, rupees } from '@/lib/club/time'

const oops = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Please try again.')

/** "Ladder · Doubles · Intermediate" */
export function leagueKind(l: League) {
  return [l.format === 'LADDER' ? 'Ladder' : 'League', l.play === 'DOUBLES' ? 'Doubles' : 'Singles', l.level === 'ANY' ? null : LEVEL_NAMES[l.level]]
    .filter(Boolean).join(' · ')
}

/** Where it stands, in a few words. */
export function leagueWhen(l: League) {
  if (l.status === 'CANCELLED') return 'Called off'
  if (l.status === 'DONE') return 'Finished'
  if (l.format === 'LADDER') return 'Always on, join any time'
  if (l.status === 'OPEN') return `Sign-ups open. Starts ${dayOf(l.startsOn)}, ${l.weeks} week${l.weeks === 1 ? '' : 's'}`
  return `Running until ${dayOf(l.endsOn ?? l.startsOn)}`
}

export function leagueRewards(l: League) {
  const parts: string[] = []
  if (l.matchChips) parts.push(`${l.matchChips} Dinks a match${l.winChips ? `, ${l.winChips} more for a win` : ''}`)
  else if (l.winChips) parts.push(`${l.winChips} Dinks for a win`)
  const prizes = [l.firstChips, l.secondChips, l.thirdChips].filter((x) => x > 0)
  if (prizes.length) parts.push(`top 3 get ${prizes.join(' / ')} Dinks${l.format === 'LADDER' ? ' every month' : ''}`)
  return parts.join(', ')
}

/** A side is a player or a pair. */
const sideWord = (l: League, n: number) => (l.play === 'DOUBLES' ? `${n} pair${n === 1 ? '' : 's'}` : `${n} player${n === 1 ? '' : 's'}`)

/**
 * Ladders and leagues for players: see what's on, join, challenge someone on
 * a ladder, enter scores and confirm the other side's.
 */
export function Leagues() {
  const queries = useQueryClient()
  const [open, setOpen] = useState<string | null>(null)
  const list = useQuery({ queryKey: ['leagues'], queryFn: () => api<League[]>('/me/leagues') })

  // ?id=... opens one straight away (links in messages), and the back button works.
  useEffect(() => {
    const read = () => setOpen(new URLSearchParams(window.location.search).get('id'))
    read()
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [])
  const show = (id: string | null) => {
    window.history.pushState(null, '', id ? `?id=${id}` : window.location.pathname)
    setOpen(id)
    window.scrollTo({ top: 0 })
  }

  useLiveEvents('/me/stream', (event) => {
    if (event !== 'league') return
    queries.invalidateQueries({ queryKey: ['leagues'] })
    queries.invalidateQueries({ queryKey: ['league'] })
  })

  if (open) return <LeagueView id={open} onBack={() => show(null)} />

  const all = list.data ?? []
  const mine = all.filter((l) => l.mySide && l.status !== 'DONE')
  const others = all.filter((l) => !l.mySide && l.status !== 'DONE')
  const done = all.filter((l) => l.status === 'DONE')

  return (
    <Page>
      <PageHeader title="Leagues and ladders" note="Play the same people every week and climb. Ladders are always on, leagues run in seasons." />
      {list.isPending && <div className="mt-16"><BallLoader label="Finding leagues" /></div>}
      {list.data && all.length === 0 && (
        <p className="mt-8 rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-mist/65">Nothing running just now. The next ladder or league will show up here.</p>
      )}
      {mine.length > 0 && <Section title="You're in" items={mine} onOpen={show} />}
      {others.length > 0 && <Section title={mine.length ? 'Join another' : 'Join in'} items={others} onOpen={show} />}
      {done.length > 0 && <Section title="Finished" items={done} onOpen={show} />}
      <div className="h-16" />
    </Page>
  )
}

function Section({ title, items, onOpen }: { title: string; items: League[]; onOpen: (id: string) => void }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      <ul className="club-stagger mt-3 grid gap-3 md:grid-cols-2">
        {items.map((l) => (
          <li key={l.id}>
            <button type="button" onClick={() => onOpen(l.id)}
              className="club-rise club-press block h-full w-full rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-left transition hover:border-lime/40">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wide text-lilac">{leagueKind(l)}</p>
                  <p className="mt-1 font-display text-xl font-bold">{l.name}</p>
                </div>
                {l.myPlace != null && (
                  <span className="shrink-0 rounded-2xl bg-lime px-3 py-1.5 text-center font-display text-night">
                    <span className="block text-[10px] font-bold uppercase leading-none">You&apos;re</span>
                    <span className="text-xl font-extrabold leading-none">#{l.myPlace}</span>
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-cream">{leagueWhen(l)}</p>
              <p className="mt-1 text-sm text-mist/60">
                {sideWord(l, l.sides)}{l.entryFee ? ` · entry ${rupees(l.entryFee)}` : ' · free to join'}
              </p>
              {leagueRewards(l) && <p className="mt-1 text-sm text-mist/60">{leagueRewards(l)}</p>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function LeagueView({ id, onBack }: { id: string; onBack: () => void }) {
  const queries = useQueryClient()
  const q = useQuery({ queryKey: ['league', id], queryFn: () => api<LeagueDetail>(`/me/leagues/${id}`) })
  const [error, setError] = useState<string | null>(null)
  const refresh = () => {
    setError(null)
    queries.invalidateQueries({ queryKey: ['league', id] })
    queries.invalidateQueries({ queryKey: ['leagues'] })
  }
  const challenge = useMutation({ mutationFn: (sideId: string) => post(`/me/leagues/${id}/challenge`, { sideId }), onSuccess: refresh, onError: (e) => setError(oops(e)) })
  const leave = useMutation({ mutationFn: () => post(`/me/leagues/${id}/leave`), onSuccess: refresh, onError: (e) => setError(oops(e)) })

  if (q.isPending) return <Page><div className="mt-16"><BallLoader label="Loading" /></div></Page>
  if (!q.data) {
    return (
      <Page>
        <button type="button" onClick={onBack} className="text-sm text-mist/60 underline">← All leagues and ladders</button>
        <p className="mt-6 text-mist/65">We couldn&apos;t find that one.</p>
      </Page>
    )
  }
  const { league: l, table, matches } = q.data
  const ladder = l.format === 'LADDER'
  const myMatches = matches.filter((m) => m.mine && m.status !== 'CONFIRMED' && m.status !== 'VOID')
  const results = matches.filter((m) => m.status === 'CONFIRMED').slice().reverse()
  const fixtures = !ladder ? matches.filter((m) => !m.mine && m.status !== 'CONFIRMED') : []
  const canJoin = !l.mySide && (ladder ? l.status === 'RUNNING' : l.status === 'OPEN') && l.sides < l.maxSides
  const canLeave = l.mySide && (ladder ? l.status === 'RUNNING' : l.status === 'OPEN')

  return (
    <Page>
      <button type="button" onClick={onBack} className="text-sm text-mist/60 underline">← All leagues and ladders</button>
      <div className="mt-4 rounded-3xl border border-white/10 bg-gradient-to-br from-lilac/[0.14] via-white/[0.03] to-transparent p-5 lg:p-7">
        <p className="text-xs font-bold uppercase tracking-wide text-lilac">{leagueKind(l)}</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">{l.name}</h1>
        <p className="mt-2 text-cream">{leagueWhen(l)}</p>
        {l.description && <p className="mt-2 max-w-2xl text-mist/70">{l.description}</p>}
        <ul className="mt-4 flex flex-wrap gap-2 text-sm">
          <li className="rounded-full bg-white/[0.07] px-3 py-1">{sideWord(l, l.sides)}{l.maxSides ? ` of ${l.maxSides}` : ''}</li>
          <li className="rounded-full bg-white/[0.07] px-3 py-1">{l.entryFee ? `Entry ${rupees(l.entryFee)}, pay at the desk` : 'Free to join'}</li>
          {ladder && <li className="rounded-full bg-white/[0.07] px-3 py-1">Challenge up to {l.challengeRange} above, play within {l.playDays} days</li>}
          {leagueRewards(l) && <li className="rounded-full bg-lime/15 px-3 py-1 text-lime">{leagueRewards(l)}</li>}
        </ul>
        {canJoin && <Join league={l} onDone={refresh} />}
        {!canJoin && !l.mySide && l.status !== 'DONE' && (
          <p className="mt-4 text-sm text-mist/60">{l.sides >= l.maxSides ? "It's full." : 'Sign-ups are closed. Look out for the next season.'}</p>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-coral" role="alert">{error}</p>}

      {myMatches.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-lg font-bold">Your matches</h2>
          <ul className="mt-3 space-y-3">
            {myMatches.map((m) => <MyMatch key={m.id} m={m} mySide={l.mySide!} ladder={ladder} onDone={refresh} />)}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-display text-lg font-bold">{ladder ? 'The ladder' : l.status === 'OPEN' ? 'Signed up so far' : 'The table'}</h2>
        {ladder && l.mySide && l.status === 'RUNNING' && (
          <p className="mt-1 text-sm text-mist/60">Beat someone above you and you take their place. Everyone in between moves down one.</p>
        )}
        {table.length === 0 ? (
          <p className="mt-3 text-sm text-mist/55">Nobody yet. Be the first.</p>
        ) : !ladder && l.status === 'OPEN' ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {table.map((r) => (
              <li key={r.sideId} className={`rounded-full px-3.5 py-1.5 text-sm ${r.me ? 'bg-lime/15 font-semibold text-lime' : 'bg-white/[0.06] text-cream'}`}>
                {r.name}{r.me ? ' (you)' : ''}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-3xl border border-white/10">
            <table className="w-full min-w-[22rem] border-separate border-spacing-0 text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-mist/50">
                <tr>
                  <th className="py-3 pl-4 pr-2 font-semibold">#</th>
                  <th className="px-2 font-semibold">{l.play === 'DOUBLES' ? 'Pair' : 'Player'}</th>
                  <th className="px-2 text-right font-semibold" title="Played">P</th>
                  <th className="px-2 text-right font-semibold" title="Won">W</th>
                  <th className="px-2 text-right font-semibold" title="Lost">L</th>
                  {!ladder && <th className="px-2 text-right font-semibold" title="Games won minus games lost">+/-</th>}
                  {ladder && <th className="pr-4" />}
                </tr>
              </thead>
              <tbody>
                {table.map((r) => <TableRow key={r.sideId} r={r} ladder={ladder} busy={challenge.isPending} onChallenge={() => challenge.mutate(r.sideId)} />)}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {fixtures.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-lg font-bold">Fixtures</h2>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {fixtures.map((m) => (
              <li key={m.id} className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
                <span className="text-xs text-mist/50">Week {m.round} · by {dayOf(m.dueOn)}</span>
                <span className="block font-semibold text-cream">{m.nameA} <span className="font-normal text-mist/50">v</span> {m.nameB}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-lg font-bold">Results</h2>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {results.map((m) => (
              <li key={m.id} className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
                <span className={m.winner === m.sideA ? 'font-bold text-cream' : 'text-mist/65'}>{m.nameA}</span>
                <span className="text-mist/45"> v </span>
                <span className={m.winner === m.sideB ? 'font-bold text-cream' : 'text-mist/65'}>{m.nameB}</span>
                <span className="mt-0.5 block tabular-nums text-mist/55">{(m.games ?? '').split(' ').join(', ')}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {canLeave && (
        <p className="mt-10 text-sm text-mist/50">
          Can&apos;t carry on?{' '}
          <button type="button" disabled={leave.isPending} onClick={() => leave.mutate()} className="underline">Leave {ladder ? 'the ladder' : 'the league'}</button>
        </p>
      )}
      <div className="h-16" />
    </Page>
  )
}

function TableRow({ r, ladder, busy, onChallenge }: { r: LeagueRow; ladder: boolean; busy: boolean; onChallenge: () => void }) {
  const diff = r.gamesFor - r.gamesAgainst
  return (
    <tr className={`[&>td]:border-t [&>td]:border-white/[0.06] ${r.me ? '[&>td]:bg-lime/[0.08]' : ''}`}>
      <td className="py-3 pl-4 pr-2 font-display font-bold tabular-nums">{r.place}</td>
      <td className="px-2">
        <span className={r.me ? 'font-semibold text-lime' : 'text-cream'}>{r.name}</span>
        {r.me && <span className="ml-1.5 text-xs text-mist/55">(you)</span>}
      </td>
      <td className="px-2 text-right tabular-nums text-mist/70">{r.played}</td>
      <td className="px-2 text-right tabular-nums">{r.won}</td>
      <td className="px-2 text-right tabular-nums text-mist/70">{r.lost}</td>
      {!ladder && <td className="px-2 text-right tabular-nums text-mist/70">{diff > 0 ? `+${diff}` : diff}</td>}
      {ladder && (
        <td className="py-2 pr-3 text-right">
          {r.canChallenge ? (
            <button type="button" disabled={busy} onClick={onChallenge} className="club-press rounded-full bg-lime px-3 py-1 text-xs font-bold text-night">Challenge</button>
          ) : r.busy && !r.me ? <span className="text-xs text-mist/45">Playing</span> : null}
        </td>
      )}
    </tr>
  )
}

function Join({ league, onDone }: { league: League; onDone: () => void }) {
  const [partner, setPartner] = useState('')
  const [error, setError] = useState<string | null>(null)
  const join = useMutation({
    mutationFn: () => post(`/me/leagues/${league.id}/join`, league.play === 'DOUBLES' ? { partnerPhone: partner } : {}),
    onSuccess: onDone,
    onError: (e) => setError(oops(e)),
  })
  function submit(ev: FormEvent) {
    ev.preventDefault()
    setError(null)
    if (league.play === 'DOUBLES' && partner.replace(/\D/g, '').length < 10) return setError("Enter your partner's mobile number.")
    join.mutate()
  }
  return (
    <form onSubmit={submit} noValidate className="mt-5 flex max-w-xl flex-wrap items-end gap-2">
      {league.play === 'DOUBLES' && (
        <label className="min-w-0 flex-1 text-sm text-mist/65">
          Your partner&apos;s mobile number
          <input className="club-field mt-1 w-full" inputMode="tel" autoComplete="off" placeholder="98765 43210" value={partner}
            onChange={(e) => setPartner(e.target.value.slice(0, 16))} />
        </label>
      )}
      <button disabled={join.isPending} className="club-press rounded-xl bg-lime px-6 py-3 font-bold text-night disabled:opacity-50">
        {join.isPending ? 'Joining…' : league.format === 'LADDER' ? 'Join the ladder' : 'Sign up'}
      </button>
      {league.play === 'DOUBLES' && <p className="basis-full text-xs text-mist/50">Your partner needs a Sync Club account with that number. We&apos;ll let them know.</p>}
      {error && <p className="basis-full text-sm text-coral" role="alert">{error}</p>}
    </form>
  )
}

function MyMatch({ m, mySide, ladder, onDone }: { m: LeagueMatch; mySide: string; ladder: boolean; onDone: () => void }) {
  const weAreA = m.sideA === mySide
  const them = weAreA ? m.nameB : m.nameA
  const [scoring, setScoring] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const act = useMutation({
    mutationFn: (what: 'confirm' | 'dispute') => post(`/me/league-matches/${m.id}/${what}`),
    onSuccess: onDone,
    onError: (e) => setError(oops(e)),
  })
  // The score as we'd read it: our points first.
  const ours = (m.games ?? '').split(' ').filter(Boolean).map((g) => {
    const [a, b] = g.split('-')
    return weAreA ? `${a}-${b}` : `${b}-${a}`
  }).join(', ')
  const weWon = m.winner === mySide
  const title = ladder ? (weAreA ? `You challenged ${them}` : `${them} challenged you`) : `You v ${them}`

  return (
    <li className={`club-rise rounded-3xl border p-5 ${m.action === 'CONFIRM' || m.status === 'DISPUTED' ? 'border-lime/40 bg-lime/[0.05]' : 'border-white/10 bg-white/[0.03]'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-bold">{title}</p>
          <p className="text-sm text-mist/60">{m.round ? `Week ${m.round} · ` : ''}Play by {dayOf(m.dueOn)}</p>
        </div>
        {m.action === 'PLAY' && !scoring && (
          <button type="button" onClick={() => setScoring(true)} className="club-press rounded-full bg-lime px-4 py-2 text-sm font-bold text-night">Enter the score</button>
        )}
      </div>

      {m.status === 'DISPUTED' && <p className="mt-2 text-sm text-cream">The score was questioned. Enter the right one, or ask the desk to sort it out.</p>}
      {m.action === 'WAIT' && (
        <p className="mt-2 text-sm text-mist/70">You entered <strong className="text-cream">{ours}</strong>. Waiting for {them} to confirm. It counts on its own after 48 hours.</p>
      )}
      {m.action === 'CONFIRM' && (
        <div className="mt-3">
          <p className="text-cream">{them} entered <strong className="tabular-nums">{ours}</strong>, {weWon ? 'a win for you' : 'a win for them'}. Is that right?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={act.isPending} onClick={() => act.mutate('confirm')} className="club-press rounded-full bg-lime px-5 py-2 text-sm font-bold text-night">Yes, that&apos;s right</button>
            <button type="button" disabled={act.isPending} onClick={() => act.mutate('dispute')} className="rounded-full border border-white/15 px-5 py-2 text-sm font-semibold">No, it&apos;s wrong</button>
          </div>
        </div>
      )}
      {scoring && (
        <ScoreForm left="You" right={them} onCancel={() => setScoring(false)}
          send={(games) => post(`/me/league-matches/${m.id}/report`, { games: games.map(([x, y]) => (weAreA ? [x, y] : [y, x])) })}
          onSent={() => { setScoring(false); onDone() }} />
      )}
      {m.action === 'WAIT' && !scoring && (
        <button type="button" onClick={() => setScoring(true)} className="mt-2 text-xs text-mist/55 underline">Change the score</button>
      )}
      {error && <p className="mt-2 text-sm text-coral" role="alert">{error}</p>}
    </li>
  )
}

/** Games as rows of two boxes, left side's points first. Sends [[left, right], ...]. */
export function ScoreForm({ left, right, send, onSent, onCancel }: {
  left: string
  right: string
  send: (games: number[][]) => Promise<unknown>
  onSent: () => void
  onCancel: () => void
}) {
  const [games, setGames] = useState<string[][]>([['', ''], ['', '']])
  const [error, setError] = useState<string | null>(null)
  const save = useMutation({ mutationFn: send, onSuccess: onSent, onError: (e) => setError(oops(e)) })
  const set = (i: number, j: number, v: string) => setGames(games.map((g, k) => (k === i ? g.map((x, n) => (n === j ? v.replace(/\D/g, '').slice(0, 2) : x)) : g)))

  function submit(ev: FormEvent) {
    ev.preventDefault()
    setError(null)
    const filled = games.filter((g) => g[0] !== '' || g[1] !== '')
    if (!filled.length) return setError('Enter at least one game.')
    if (filled.some((g) => g[0] === '' || g[1] === '')) return setError('Fill in both scores for every game.')
    const nums = filled.map((g) => [Number(g[0]), Number(g[1])])
    if (nums.some(([x, y]) => x === y)) return setError("A game can't end level.")
    const a = nums.filter(([x, y]) => x > y).length
    if (a * 2 === nums.length) return setError('Someone has to win more games.')
    save.mutate(nums)
  }

  return (
    <form onSubmit={submit} noValidate className="mt-4 max-w-sm space-y-2">
      <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 text-xs font-semibold text-mist/60">
        <span />
        <span className="truncate text-center">{left}</span>
        <span className="truncate text-center">{right}</span>
      </div>
      {games.map((g, i) => (
        <div key={i} className="grid grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2">
          <span className="text-xs text-mist/50">Game {i + 1}</span>
          <input className="club-field w-full min-w-0 py-2 text-center tabular-nums" inputMode="numeric" aria-label={`Game ${i + 1}, ${left}`} value={g[0]} onChange={(e) => set(i, 0, e.target.value)} />
          <input className="club-field w-full min-w-0 py-2 text-center tabular-nums" inputMode="numeric" aria-label={`Game ${i + 1}, ${right}`} value={g[1]} onChange={(e) => set(i, 1, e.target.value)} />
        </div>
      ))}
      <div className="flex flex-wrap gap-3 text-xs">
        {games.length < 5 && <button type="button" onClick={() => setGames([...games, ['', '']])} className="text-lime underline">+ Another game</button>}
        {games.length > 1 && <button type="button" onClick={() => setGames(games.slice(0, -1))} className="text-mist/55 underline">Remove a game</button>}
      </div>
      {error && <p className="text-sm text-coral" role="alert">{error}</p>}
      <div className="flex gap-2 pt-1">
        <button disabled={save.isPending} className="club-press flex-1 rounded-xl bg-lime py-2.5 font-bold text-night disabled:opacity-50">{save.isPending ? 'Sending…' : 'Send the score'}</button>
        <button type="button" onClick={onCancel} className="rounded-xl border border-white/15 px-4 text-sm">Cancel</button>
      </div>
    </form>
  )
}
