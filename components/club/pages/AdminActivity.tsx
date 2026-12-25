'use client'

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { api, type AuditEntry, type AuditPage } from '@/lib/club/api'
import { siteHistory, type SiteChange } from '@/lib/site-history'

/** Readable names for the club's own audit entries. */
const ACTIONS: Record<string, string> = {
  CAMPAIGN_CREATE: 'Started an email draft',
  CAMPAIGN_DELETE: 'Deleted an email draft',
  CAMPAIGN_SEND: 'Sent an email to members',
  CHALLENGE_CREATE: 'Started a challenge',
  CHALLENGE_UPDATE: 'Changed a challenge',
  CHALLENGE_CANCEL: 'Cancelled a challenge',
  CHIPS_ADJUSTED: "Changed a player's Dinks",
  EVENT_CREATE: 'Created an event',
  EVENT_UPDATE: 'Changed an event',
  EVENT_CANCEL: 'Cancelled an event',
  EVENT_FINISH: 'Recorded event results',
  EXPENSE_ADD: 'Added an expense',
  EXPENSE_DELETE: 'Deleted an expense',
  ROLE_CHANGED: "Changed someone's access",
  DINK_VALUE: 'Changed what a Dink is worth',
  EXPORT: 'Downloaded a spreadsheet',
}

/** What each download is called on the Downloads page. */
const EXPORT_NAMES: Record<string, string> = {
  players: 'Players', bookings: 'Bookings', cafe: 'Café orders', packs: 'Game packs',
  gifts: 'Gift cards', dinks: 'Dinks', expenses: 'Expenses',
}

/** And for changes recorded by path (everything else at the desk and in the admin). */
const PATHS: [RegExp, string][] = [
  [/^PUT \/admin\/cafe\/settings$/, 'Changed café hours and settings'],
  [/^POST \/admin\/cafe\/(items|categories)$/, 'Added to the café menu'],
  [/^PATCH \/admin\/cafe\/(items|categories)\//, 'Changed the café menu'],
  [/^POST \/admin\/media$/, 'Uploaded a photo'],
  [/^POST \/admin\/courts$/, 'Added a court'],
  [/^PATCH \/admin\/courts\//, 'Changed a court'],
  [/^PUT \/admin\/pricing$/, 'Changed prices and opening hours'],
  [/^PUT \/admin\/partners$/, 'Changed the District and Hudle links'],
  [/^PUT \/admin\/campaigns\//, 'Edited an email draft'],
  [/^POST \/admin\/campaigns\/.+\/test$/, 'Sent a test email'],
  [/^POST \/staff\/bookings$/, 'Booked a walk-in'],
  [/^POST \/staff\/bookings\/.+\/played$/, 'Marked a game played'],
  [/^POST \/staff\/bookings\/.+\/no-show$/, 'Marked a no-show'],
  [/^POST \/staff\/bookings\/.+\/verify$/, 'Confirmed a District or Hudle booking'],
  [/^POST \/staff\/bookings\/.+\/reject$/, 'Turned down a District or Hudle claim'],
  [/^POST \/staff\/cafe\/orders\/.+\/status$/, 'Moved a café order along'],
  [/^POST \/staff\/cafe\/orders\/.+\/settle$/, 'Took payment for a café order'],
  [/^POST \/staff\/cafe\/orders\/.+\/cancel$/, 'Cancelled a café order'],
  [/^PATCH \/staff\/cafe\/items\/.+\/stock$/, 'Marked an item in or out of stock'],
  [/^POST \/staff\/events\/entries\/.+\/check-in$/, 'Checked a player in at an event'],
]

function describe(e: AuditEntry) {
  if (e.action !== 'CHANGE') return ACTIONS[e.action] ?? e.action
  const t = e.target ?? ''
  return PATHS.find(([re]) => re.test(t))?.[1] ?? t
}

/** A short note on what was sent, where it says something useful. */
function extra(e: AuditEntry): string | null {
  const d = e.details ?? {}
  if (e.action === 'DINK_VALUE' && e.target) {
    const [from, to] = e.target.replace(' paise', '').split(' to ').map(Number)
    return `₹${(from / 100).toFixed(2)} to ₹${(to / 100).toFixed(2)}`
  }
  if (e.action === 'ROLE_CHANGED') return `${d.from} to ${d.to}`
  if (e.action === 'EXPORT') {
    const what = EXPORT_NAMES[e.target ?? ''] ?? e.target
    return d.from ? `${what}, ${d.from === d.to ? d.from : `${d.from} to ${d.to}`}` : what
  }
  if (e.action === 'CHIPS_ADJUSTED') return `${Number(d.delta) > 0 ? '+' : ''}${d.delta} Dinks${d.reason ? `: ${d.reason}` : ''}`
  const body = d.body as Record<string, unknown> | string | undefined
  if (body && typeof body === 'object') {
    if ('status' in body && typeof body.status === 'string') return `To ${body.status.toLowerCase()}`
    if ('method' in body && typeof body.method === 'string') return `Paid by ${body.method.toLowerCase()}`
    if ('inStock' in body) return body.inStock ? 'In stock' : 'Sold out'
    if ('reason' in body && body.reason) return String(body.reason)
  }
  return null
}

type Row =
  | { kind: 'club'; at: string; who: string; whoSub: string | null; what: string; note: string | null; raw: AuditEntry }
  | { kind: 'site'; at: string; who: string; whoSub: string | null; what: string; note: string | null; raw: SiteChange }

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
const dayOf = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })

/**
 * Who did what, newest first: every change in the club's admin and at the
 * front desk, and every publish of the website, in one list. Filter by person
 * or by where the change was made; open one to see exactly what was sent.
 */
export function AdminActivity() {
  const [person, setPerson] = useState('')
  const [where, setWhere] = useState<'all' | 'club' | 'site'>('all')
  const [open, setOpen] = useState<string | null>(null)

  const club = useInfiniteQuery({
    queryKey: ['audit', person],
    initialPageParam: '',
    queryFn: ({ pageParam }) =>
      api<AuditPage>(`/admin/audit?limit=100${pageParam ? `&before=${encodeURIComponent(pageParam)}` : ''}${person ? `&actor=${person}` : ''}`),
    getNextPageParam: (last) => (last.entries.length === 100 ? last.entries[last.entries.length - 1].createdAt : undefined),
  })
  const site = useQuery({ queryKey: ['site-history'], queryFn: () => siteHistory(50), staleTime: 60_000 })
  const people = club.data?.pages[0]?.people ?? []
  const personEmail = people.find((p) => p.id === person)?.email?.toLowerCase()

  const rows = useMemo(() => {
    const out: Row[] = []
    if (where !== 'site') {
      for (const page of club.data?.pages ?? []) {
        for (const e of page.entries) {
          out.push({ kind: 'club', at: e.createdAt, who: e.actorName ?? e.actorEmail ?? 'Someone', whoSub: e.actorEmail, what: describe(e), note: extra(e), raw: e })
        }
      }
    }
    if (where !== 'club') {
      for (const c of site.data ?? []) {
        if (person && (!personEmail || c.by?.toLowerCase() !== personEmail)) continue
        out.push({ kind: 'site', at: c.at, who: c.by ?? 'Before names were recorded', whoSub: null, what: c.summary, note: null, raw: c })
      }
    }
    return out.sort((a, b) => b.at.localeCompare(a.at))
  }, [club.data, site.data, where, person, personEmail])

  // Grouped by day.
  const days: [string, Row[]][] = []
  for (const r of rows) {
    const d = dayOf(r.at)
    if (days.at(-1)?.[0] === d) days.at(-1)![1].push(r)
    else days.push([d, [r]])
  }

  return (
    <main className="mx-auto max-w-5xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Activity</h1>
      <p className="mt-1 text-sm text-mist/55">
        Every change made in the admin, at the front desk and on the website: who did it, when, and what they changed.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <select className="club-field club-select w-56" value={person} onChange={(e) => setPerson(e.target.value)} aria-label="Person">
          <option value="">Everyone</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>{p.name ?? p.email}</option>
          ))}
        </select>
        <div className="flex rounded-xl border border-white/10 p-1" role="group" aria-label="Where">
          {(['all', 'club', 'site'] as const).map((w) => (
            <button key={w} type="button" onClick={() => setWhere(w)} aria-pressed={where === w}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${where === w ? 'bg-cream text-night' : 'text-mist/65'}`}>
              {w === 'all' ? 'Everything' : w === 'club' ? 'Club and desk' : 'Website'}
            </button>
          ))}
        </div>
      </div>

      {(club.isLoading || site.isLoading) && <p className="mt-6 text-mist/50">Loading…</p>}
      {site.error && where !== 'club' && <p className="mt-4 text-sm text-mist/50">Website changes couldn&apos;t load just now: {(site.error as Error).message}</p>}
      {!club.isLoading && rows.length === 0 && <p className="mt-6 rounded-2xl border border-white/10 p-6 text-mist/60">Nothing yet.</p>}

      <div className="mt-6 space-y-6">
        {days.map(([d, list]) => (
          <section key={d}>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-mist/45">{d}</h2>
            <ul className="mt-2 divide-y divide-white/8 rounded-2xl border border-white/10 bg-white/[0.03]">
              {list.map((r) => {
                const id = r.kind === 'club' ? r.raw.id : r.raw.sha
                const isOpen = open === id
                return (
                  <li key={id}>
                    <button type="button" onClick={() => setOpen(isOpen ? null : id)} aria-expanded={isOpen}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left text-sm hover:bg-white/[0.03]">
                      <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${r.kind === 'site' ? 'bg-lilac/15 text-lilac' : 'bg-lime/15 text-lime'}`}>
                        {r.kind === 'site' ? 'Website' : 'Club'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-cream">{r.what}</span>
                        <span className="block text-xs text-mist/55">
                          {r.who}{r.note ? ` · ${r.note}` : ''}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-mist/50">{when(r.at).split(', ').at(-1)}</span>
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 text-xs text-mist/70">
                        {r.kind === 'site' ? (
                          r.raw.details.length > 0 ? (
                            <ul className="list-disc space-y-0.5 pl-5">{r.raw.details.map((x, i) => <li key={i}>{x}</li>)}</ul>
                          ) : (
                            <p>{r.raw.summary}</p>
                          )
                        ) : (
                          <>
                            <p>{r.whoSub && r.whoSub !== r.who ? `${r.whoSub} · ` : ''}{when(r.at)}{r.raw.target && r.raw.action !== 'CHANGE' && r.raw.action !== 'DINK_VALUE' && r.raw.action !== 'EXPORT' ? ` · ${r.raw.target}` : ''}</p>
                            {r.raw.details && (
                              <pre className="club-scroll-x mt-2 max-h-64 overflow-auto rounded-xl bg-night/70 p-3 text-[11px] leading-relaxed">
                                {JSON.stringify((r.raw.details as Record<string, unknown>).body ?? r.raw.details, null, 2)}
                              </pre>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>

      {club.hasNextPage && where !== 'site' && (
        <button type="button" onClick={() => club.fetchNextPage()} disabled={club.isFetchingNextPage}
          className="mt-6 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold disabled:opacity-50">
          {club.isFetchingNextPage ? 'Loading…' : 'Show older'}
        </button>
      )}
      <div className="h-16" />
    </main>
  )
}
