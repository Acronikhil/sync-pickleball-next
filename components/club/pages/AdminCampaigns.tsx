'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { ApiError, TIER_NAMES, api, post, type Audience, type Campaign, type Segment, type Tier } from '@/lib/club/api'

const SEGMENTS: [Segment, string][] = [
  ['ALL', 'Everyone'],
  ['ACTIVE', 'Played recently'],
  ['LAPSED', 'Haven’t played in a while'],
  ['NEVER_PLAYED', 'Signed up, never played'],
  ['TIER', 'One tier'],
  ['BIRTHDAY_MONTH', 'Birthday this month'],
]
const TIERS = Object.keys(TIER_NAMES) as Tier[]

/** The group in words, for the list: "Played in the last 30 days". */
function groupName(c: Pick<Campaign, 'segment' | 'days' | 'tier'>) {
  const days = c.days ?? 30
  switch (c.segment) {
    case 'ACTIVE': return `Played in the last ${days} days`
    case 'LAPSED': return `Played before, not in the last ${days} days`
    case 'TIER': return `${c.tier ? TIER_NAMES[c.tier] : 'One'} tier`
    default: return SEGMENTS.find(([s]) => s === c.segment)?.[1] ?? c.segment
  }
}

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })

interface Draft {
  id: string | null
  subject: string
  body: string
  segment: Segment
  days: string
  tier: Tier
}

const EMPTY: Draft = { id: null, subject: '', body: '', segment: 'ALL', days: '30', tier: 'PRO' }

/**
 * Club news by email: write it, pick who gets it (with a live count), send a
 * test to yourself, then send it once. Members who said no to club news are
 * left out, and every email carries a link to stop them.
 */
export function AdminCampaigns() {
  const queries = useQueryClient()
  const list = useQuery({ queryKey: ['campaigns'], queryFn: () => api<Campaign[]>('/admin/campaigns') })
  const [d, setD] = useState<Draft>(EMPTY)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)

  const group = {
    segment: d.segment,
    ...(d.segment === 'ACTIVE' || d.segment === 'LAPSED' ? { days: Number(d.days) || 30 } : {}),
    ...(d.segment === 'TIER' ? { tier: d.tier } : {}),
  }
  // Count the group a moment after the last change, not on every keystroke.
  const [counted, setCounted] = useState(group)
  const groupKey = JSON.stringify(group)
  useEffect(() => {
    const t = setTimeout(() => setCounted(JSON.parse(groupKey)), 300)
    return () => clearTimeout(t)
  }, [groupKey])
  const audience = useQuery({
    queryKey: ['campaign-audience', counted],
    queryFn: () => post<Audience>('/admin/campaigns/audience', counted),
  })

  const body = { subject: d.subject.trim(), body: d.body.trim(), ...group }
  const fail = (fallback: string) => (e: unknown) => setNote({ ok: false, text: e instanceof ApiError ? e.message : fallback })
  const refresh = () => queries.invalidateQueries({ queryKey: ['campaigns'] })

  /** Saves the draft (new or changed) and returns it. */
  async function saveDraft(): Promise<Campaign> {
    const saved = d.id
      ? await api<Campaign>(`/admin/campaigns/${d.id}`, { method: 'PUT', body: JSON.stringify(body) })
      : await post<Campaign>('/admin/campaigns', body)
    setD((x) => ({ ...x, id: saved.id }))
    refresh()
    return saved
  }

  const save = useMutation({
    mutationFn: saveDraft,
    onSuccess: () => setNote({ ok: true, text: 'Draft saved.' }),
    onError: fail('Could not save. Please try again.'),
  })
  const test = useMutation({
    mutationFn: async () => {
      const c = await saveDraft()
      return post<{ sentTo: string }>(`/admin/campaigns/${c.id}/test`)
    },
    onSuccess: (r) => setNote({ ok: true, text: `Test sent to ${r.sentTo}. Have a look before sending it to everyone.` }),
    onError: fail('The test didn’t go out. Please try again.'),
  })
  const send = useMutation({
    mutationFn: async () => {
      const c = await saveDraft()
      return post<{ sent: number }>(`/admin/campaigns/${c.id}/send`)
    },
    onSuccess: (r) => {
      setD(EMPTY)
      setNote({ ok: true, text: `Sent to ${r.sent} ${r.sent === 1 ? 'member' : 'members'}.` })
      refresh()
    },
    onError: fail('It didn’t send. Please try again.'),
  })
  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/campaigns/${id}`, { method: 'DELETE' }),
    onSuccess: (_, id) => {
      if (d.id === id) setD(EMPTY)
      refresh()
    },
    onError: fail('Could not delete it.'),
  })

  const busy = save.isPending || test.isPending || send.isPending
  const n = audience.data?.count ?? 0
  const ready = d.subject.trim() !== '' && d.body.trim() !== ''

  function check(): boolean {
    setNote(null)
    if (!ready) {
      setNote({ ok: false, text: 'Write a subject and a message first.' })
      return false
    }
    return true
  }

  const drafts = (list.data ?? []).filter((c) => c.status === 'DRAFT')
  const sent = (list.data ?? []).filter((c) => c.status === 'SENT')

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Email members</h1>
      <p className="mt-1 text-sm text-mist/55">
        Club news to a group of members. Anyone who said no to club news is left out, and every email has a link to stop them.
      </p>

      <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8">
        <section className="space-y-4 rounded-3xl border border-white/10 bg-[#120c25] p-5">
          <div className="flex items-center justify-between">
            <p className="font-display font-bold">{d.id ? 'Edit draft' : 'New email'}</p>
            {d.id && (
              <button type="button" onClick={() => { setD(EMPTY); setNote(null) }} className="text-sm text-mist/55 underline underline-offset-4">
                Start a new one
              </button>
            )}
          </div>
          <label className="block">
            <span className="text-sm font-semibold text-mist/70">Subject</span>
            <input className="club-field mt-2 w-full" maxLength={150} placeholder="{name}, the Christmas Mixer is open" value={d.subject}
              onChange={(e) => setD({ ...d, subject: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-mist/70">Message</span>
            <textarea className="club-field mt-2 min-h-56 w-full resize-y leading-relaxed" maxLength={4000} value={d.body}
              placeholder={'Hi {name},\n\nThe Christmas Mixer is on Thursday the 24th from 6 pm. Santa hats on court, hot chocolate after.\n\nSign up in the club before the spots go.\n\nSee you on court,\nTeam Sync'}
              onChange={(e) => setD({ ...d, body: e.target.value })} />
            <span className="mt-1.5 block text-xs text-mist/50">
              {'{name}'} becomes each member&apos;s first name. Leave a blank line to start a new paragraph. {d.body.length}/4000
            </span>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-mist/70">Who gets it</span>
              <select className="club-field club-select mt-2 w-full" value={d.segment} onChange={(e) => setD({ ...d, segment: e.target.value as Segment })}>
                {SEGMENTS.map(([s, label]) => <option key={s} value={s}>{label}</option>)}
              </select>
            </label>
            {(d.segment === 'ACTIVE' || d.segment === 'LAPSED') && (
              <label className="block">
                <span className="text-sm font-semibold text-mist/70">{d.segment === 'ACTIVE' ? 'Played in the last' : 'Not played in the last'}</span>
                <div className="club-field mt-2 flex items-center gap-2 py-0 focus-within:border-lime">
                  <input className="w-full min-w-0 appearance-none border-0 bg-transparent p-0 py-3.5 text-cream caret-lime outline-none"
                    inputMode="numeric" value={d.days} onChange={(e) => setD({ ...d, days: e.target.value.replace(/\D/g, '').slice(0, 3) })} />
                  <span className="text-mist/60">days</span>
                </div>
              </label>
            )}
            {d.segment === 'TIER' && (
              <label className="block">
                <span className="text-sm font-semibold text-mist/70">Tier</span>
                <select className="club-field club-select mt-2 w-full" value={d.tier} onChange={(e) => setD({ ...d, tier: e.target.value as Tier })}>
                  {TIERS.map((t) => <option key={t} value={t}>{TIER_NAMES[t]}</option>)}
                </select>
              </label>
            )}
          </div>

          <div className="rounded-2xl bg-white/[0.04] p-4 text-sm" aria-live="polite">
            {audience.isLoading ? (
              <p className="text-mist/55">Counting…</p>
            ) : audience.data ? (
              <>
                <p className="text-cream">
                  Goes to <span className="font-display text-lg font-bold text-lime tabular-nums">{n}</span> {n === 1 ? 'member' : 'members'}
                  {audience.data.sample.length > 0 && <span className="text-mist/60"> like {audience.data.sample.join(', ')}</span>}
                </p>
                {audience.data.withoutConsent > 0 && (
                  <p className="mt-1 text-mist/55">
                    {audience.data.withoutConsent} more in this group said no to club news, so they won&apos;t get it.
                  </p>
                )}
                {!audience.data.emailOn && (
                  <p className="mt-2 text-amber-200">Email isn&apos;t connected yet, so sending won&apos;t work until it is. You can still write and save drafts.</p>
                )}
              </>
            ) : null}
          </div>

          {note && <p className={`text-sm ${note.ok ? 'text-lime' : 'text-coral'}`} role={note.ok ? 'status' : 'alert'}>{note.text}</p>}

          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => check() && save.mutate()}
              className="club-press rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold disabled:opacity-50">
              {save.isPending ? 'Saving…' : 'Save draft'}
            </button>
            <button type="button" disabled={busy} onClick={() => check() && test.mutate()}
              className="club-press rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold disabled:opacity-50">
              {test.isPending ? 'Sending…' : 'Send me a test'}
            </button>
            <button type="button" disabled={busy || n === 0}
              onClick={() => check() && window.confirm(`Send "${d.subject.trim()}" to ${n} ${n === 1 ? 'member' : 'members'} now? It can only be sent once.`) && send.mutate()}
              className="club-press ml-auto rounded-xl bg-lime px-5 py-2.5 text-sm font-semibold text-night disabled:opacity-50">
              {send.isPending ? 'Sending…' : `Send to ${n} ${n === 1 ? 'member' : 'members'}`}
            </button>
          </div>
        </section>

        <aside className="mt-8 space-y-6 lg:mt-0">
          <section>
            <h2 className="font-display font-bold">Drafts</h2>
            {drafts.length === 0 && <p className="mt-2 text-sm text-mist/50">None right now.</p>}
            <ul className="mt-2 space-y-2">
              {drafts.map((c) => (
                <li key={c.id} className={`rounded-2xl border p-3 text-sm ${d.id === c.id ? 'border-lime/50 bg-lime/[0.05]' : 'border-white/10 bg-white/[0.03]'}`}>
                  <button type="button" className="block w-full text-left"
                    onClick={() => {
                      setNote(null)
                      setD({ id: c.id, subject: c.subject, body: c.body, segment: c.segment, days: String(c.days ?? 30), tier: c.tier ?? 'PRO' })
                    }}>
                    <span className="block truncate font-semibold text-cream">{c.subject || 'No subject yet'}</span>
                    <span className="block text-xs text-mist/55">{groupName(c)} · saved {when(c.updatedAt)}</span>
                  </button>
                  <button type="button" onClick={() => window.confirm('Delete this draft?') && remove.mutate(c.id)}
                    className="mt-1 text-xs text-mist/45 hover:text-coral">
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="font-display font-bold">Sent</h2>
            {sent.length === 0 && <p className="mt-2 text-sm text-mist/50">Nothing sent yet.</p>}
            <ul className="mt-2 space-y-2">
              {sent.map((c) => (
                <li key={c.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm">
                  <span className="block truncate font-semibold text-cream">{c.subject}</span>
                  <span className="block text-xs text-mist/55">
                    {c.sentAt && when(c.sentAt)} · {c.sentCount ?? 0} {c.sentCount === 1 ? 'member' : 'members'} · {groupName(c)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
      <div className="h-16" />
    </main>
  )
}
