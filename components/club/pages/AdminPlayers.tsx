'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useDeferredValue, useState, type FormEvent } from 'react'
import { ApiError, api, post, put, type PlayerDetail, type PlayerRow } from '@/lib/club/api'
import { money } from '@/lib/club/chartTheme'
import { dayOf } from '@/lib/club/time'

const SORTS: [string, string][] = [
  ['recent', 'Newest'],
  ['games', 'Most games'],
  ['spend', 'Most spent'],
  ['chips', 'Most chips'],
  ['lastPlayed', 'Played recently'],
  ['name', 'Name'],
]
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Spreadsheet-friendly copy of what's on screen. */
function downloadCsv(rows: PlayerRow[]) {
  const head = ['Name', 'Phone', 'Email', 'Birthday', 'Role', 'Joined', 'Games', 'Last played', 'Court spend', 'Café orders', 'Café spend', 'Chips', 'Happy to get news']
  const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = rows.map((r) => [r.name, r.phone, r.email, r.birthday, r.role, r.joinedAt.slice(0, 10), r.games,
    r.lastPlayed?.slice(0, 10), r.courtSpend, r.cafeOrders, r.cafeSpend, r.chips, r.marketingConsent ? 'yes' : 'no'].map(cell).join(','))
  const blob = new Blob(['﻿' + [head.map(cell).join(','), ...lines].join('\r\n')], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `sync-players-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

/** Every member with their lifetime numbers, searchable, sortable and exportable. */
export function AdminPlayers() {
  const [q, setQ] = useState('')
  const search = useDeferredValue(q)
  const [sort, setSort] = useState('recent')
  const [month, setMonth] = useState('')
  const [repeat, setRepeat] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const params = new URLSearchParams({ sort, repeat: String(repeat) })
  if (search.trim()) params.set('q', search.trim())
  if (month) params.set('birthdayMonth', month)
  const list = useQuery({ queryKey: ['players', params.toString()], queryFn: () => api<PlayerRow[]>(`/admin/players?${params}`) })
  const rows = list.data ?? []
  const field = 'rounded-xl border border-white/10 bg-night/60 px-3 py-2 text-sm outline-none focus:border-lime'

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold">Players</h1>
        <button onClick={() => downloadCsv(rows)} disabled={!rows.length} className="rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold disabled:opacity-40">
          Download CSV
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or email" className={`${field} min-w-56 flex-1`} aria-label="Search players" />
        <select value={sort} onChange={(e) => setSort(e.target.value)} className={field} aria-label="Sort by">
          {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select value={month} onChange={(e) => setMonth(e.target.value)} className={field} aria-label="Birthday month">
          <option value="">Any birthday</option>
          {MONTHS.map((m, i) => <option key={m} value={i + 1}>Birthday in {m}</option>)}
        </select>
        <label className={`${field} flex items-center gap-2`}>
          <input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} className="accent-[#d8f65a]" />
          Played 2+ times
        </label>
      </div>

      <p className="mt-3 text-xs text-mist/50">{list.isLoading ? 'Loading…' : `${rows.length} ${rows.length === 1 ? 'player' : 'players'}`}</p>

      <div className="mt-2 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-white/[0.03] text-xs text-mist/55">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Player</th>
              <th className="px-3 py-2.5 font-semibold">Joined</th>
              <th className="px-3 py-2.5 text-right font-semibold">Games</th>
              <th className="px-3 py-2.5 font-semibold">Last played</th>
              <th className="px-3 py-2.5 text-right font-semibold">Courts</th>
              <th className="px-3 py-2.5 text-right font-semibold">Café</th>
              <th className="px-3 py-2.5 text-right font-semibold">Chips</th>
              <th className="px-3 py-2.5 font-semibold">Birthday</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((r) => (
              <tr key={r.id} onClick={() => setOpen(r.id)} className="cursor-pointer hover:bg-white/[0.03]">
                <td className="px-3 py-2.5">
                  <button className="text-left" onClick={() => setOpen(r.id)}>
                    <span className="font-semibold">{r.name ?? 'No name yet'}</span>
                    {r.role !== 'PLAYER' && <span className="ml-2 rounded-full bg-lilac/15 px-2 py-0.5 text-[10px] font-semibold text-lilac">{r.role === 'ADMIN' ? 'Admin' : 'Staff'}</span>}
                    <span className="block text-xs text-mist/50">{r.phone ?? r.email}</span>
                  </button>
                </td>
                <td className="px-3 py-2.5 text-mist/70">{dayOf(r.joinedAt)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{r.games}</td>
                <td className="px-3 py-2.5 text-mist/70">{r.lastPlayed ? dayOf(r.lastPlayed) : 'Not yet'}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{money(r.courtSpend)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{money(r.cafeSpend)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{r.chips}</td>
                <td className="px-3 py-2.5 text-mist/70">{r.birthday ? new Date(`${r.birthday}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && <PlayerDrawer id={open} onClose={() => setOpen(null)} />}
    </main>
  )
}

const KIND = { BOOKING: '🎾', CAFE: '☕', CHIPS: '🪙' }
const CHIP_WORDS: Record<string, string> = {
  WELCOME: 'Welcome bonus', BOOKING: 'Chips for a game', REFERRAL: 'Friend bonus', BIRTHDAY: 'Birthday chips',
  EVENT: 'Event chips', CAFE: 'Chips for a café order', REDEEM: 'Chips used', ADJUST: 'Changed by the club',
  EXPIRE: 'Chips expired', REVERSAL: 'Chips given back',
}
const SOURCE_WORDS: Record<string, string> = { SITE: 'Booked in the app', DISTRICT: 'District', HUDLE: 'Hudle', WALKIN: 'Booked at the desk' }

/** Turns the raw history row into words people read. */
function describe(t: PlayerDetail['timeline'][number]) {
  if (t.kind === 'CHIPS') return { title: CHIP_WORDS[t.title] ?? t.title, detail: t.detail }
  if (t.kind === 'BOOKING') {
    const [source, ...ref] = (t.detail ?? '').split(' ')
    return { title: t.title, detail: [SOURCE_WORDS[source] ?? source, ...ref].join(' ') }
  }
  return { title: t.title, detail: t.detail }
}

function PlayerDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const queries = useQueryClient()
  const detail = useQuery({ queryKey: ['player', id], queryFn: () => api<PlayerDetail>(`/admin/players/${id}`) })
  const [delta, setDelta] = useState('')
  const [reason, setReason] = useState('')
  const refresh = (d: PlayerDetail) => {
    queries.setQueryData(['player', id], d)
    queries.invalidateQueries({ queryKey: ['players'] })
  }
  const role = useMutation({ mutationFn: (r: string) => put<PlayerDetail>(`/admin/players/${id}/role`, { role: r }), onSuccess: refresh })
  const chips = useMutation({
    mutationFn: () => post<PlayerDetail>(`/admin/players/${id}/chips`, { delta: Number(delta), reason }),
    onSuccess: (d) => {
      setDelta('')
      setReason('')
      refresh(d)
    },
  })
  const d = detail.data
  const p = d?.player

  function submit(e: FormEvent) {
    e.preventDefault()
    chips.mutate()
  }

  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-night/60 backdrop-blur-sm" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={p?.name ?? 'Player'}
        className="h-full w-full max-w-md overflow-y-auto border-l border-white/10 bg-ink p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold">{p?.name ?? 'Player'}</h2>
            {p && <p className="text-sm text-mist/60">{[p.phone, p.email].filter(Boolean).join(' · ')}</p>}
          </div>
          <button onClick={onClose} className="text-sm text-mist/60">Close</button>
        </div>
        {!d && <p className="mt-6 text-mist/50">Loading…</p>}
        {d && p && (
          <>
            <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
              {[['Games', String(p.games)], ['Spent', money(p.courtSpend + p.cafeSpend)], ['Chips', String(p.chips)]].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-white/[0.04] p-2.5">
                  <dt className="text-[11px] text-mist/50">{k}</dt>
                  <dd className="font-display text-lg font-bold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <ul className="mt-4 space-y-1 text-sm text-mist/75">
              <li>Joined {dayOf(p.joinedAt)}{d.invitedBy && `, invited by ${d.invitedBy}`}</li>
              {p.birthday && <li>Birthday {new Date(`${p.birthday}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}</li>}
              {d.usualTime && <li>Usually plays: {d.usualTime}</li>}
              {d.favourites.length > 0 && <li>Café favourites: {d.favourites.join(', ')}</li>}
              <li>Invited {d.friendsInvited} {d.friendsInvited === 1 ? 'friend' : 'friends'} · code {d.referralCode}</li>
              <li>{p.marketingConsent ? 'Happy to get news and offers' : 'Does not want news or offers'}</li>
            </ul>

            <section className="mt-5 rounded-2xl border border-white/10 p-4">
              <h3 className="text-sm font-semibold">Access</h3>
              <div className="mt-2 flex gap-2">
                {(['PLAYER', 'STAFF', 'ADMIN'] as const).map((r) => (
                  <button key={r} disabled={role.isPending} onClick={() => r !== p.role && confirm(`Make ${p.name ?? 'this player'} ${r === 'PLAYER' ? 'a player' : r === 'STAFF' ? 'staff' : 'an admin'}?`) && role.mutate(r)}
                    aria-pressed={p.role === r}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${p.role === r ? 'bg-lime text-night' : 'bg-white/5 text-mist/70'}`}>
                    {r === 'PLAYER' ? 'Player' : r === 'STAFF' ? 'Staff' : 'Admin'}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-mist/45">Staff can use the desk and kitchen. Admins can see everything here. Takes effect when they next open the app.</p>
              {role.error && <p role="alert" className="mt-2 text-xs text-coral">{role.error instanceof ApiError ? role.error.message : 'Could not change it.'}</p>}
            </section>

            <form onSubmit={submit} className="mt-4 rounded-2xl border border-white/10 p-4">
              <h3 className="text-sm font-semibold">Give or take chips</h3>
              <div className="mt-2 flex gap-2">
                <input value={delta} onChange={(e) => setDelta(e.target.value.replace(/[^\d-]/g, ''))} placeholder="50 or -50" aria-label="Chips to add or remove"
                  className="w-24 rounded-lg border border-white/10 bg-night/60 px-2 py-1.5 text-sm outline-none focus:border-lime" />
                <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="Why (the player sees this)" aria-label="Reason"
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-night/60 px-2 py-1.5 text-sm outline-none focus:border-lime" />
              </div>
              {chips.error && <p role="alert" className="mt-2 text-xs text-coral">{chips.error instanceof ApiError ? chips.error.message : 'Could not change chips.'}</p>}
              <button disabled={!delta || delta === '-' || !reason.trim() || chips.isPending} className="mt-2 rounded-lg bg-lime px-3 py-1.5 text-sm font-semibold text-night disabled:opacity-40">
                Save
              </button>
            </form>

            <h3 className="mt-6 text-sm font-semibold">History</h3>
            <ol className="mt-2 space-y-2">
              {d.timeline.map((t, i) => {
                const words = describe(t)
                return (
                <li key={i} className="flex gap-3 text-sm">
                  <span aria-hidden className="pt-0.5">{KIND[t.kind]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex justify-between gap-2">
                      <span className="truncate">{words.title}</span>
                      {t.amount !== null && <span className="shrink-0 tabular-nums text-mist/70">{money(t.amount)}</span>}
                      {t.chips !== null && <span className={`shrink-0 tabular-nums ${t.chips > 0 ? 'text-lime' : 'text-mist/60'}`}>{t.chips > 0 ? '+' : ''}{t.chips}</span>}
                    </p>
                    <p className="truncate text-xs text-mist/45">{dayOf(t.at)}{words.detail && ` · ${words.detail}`}</p>
                  </div>
                </li>
                )
              })}
            </ol>
          </>
        )}
      </aside>
    </div>
  )
}
