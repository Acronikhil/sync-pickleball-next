'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError, api, patch, post, put, type CourtRow, type PartnerLinks, type PriceRow } from '@/lib/club/api'
import { rupees } from '@/lib/club/time'
import { dinkWorth, rupeesFor } from '@/lib/club/dinks'

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** Admin: courts, and the price list (which also sets the opening hours). */
export function AdminVenue() {
  return (
    <main className="mx-auto max-w-5xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Courts and prices</h1>
      <Courts />
      <Prices />
      <DinkValueSetting />
      <Partners />
    </main>
  )
}

function Courts() {
  const queries = useQueryClient()
  const courts = useQuery({ queryKey: ['admin-courts'], queryFn: () => api<CourtRow[]>('/admin/courts') })
  const [name, setName] = useState('')
  const refresh = () => {
    queries.invalidateQueries({ queryKey: ['admin-courts'] })
    queries.invalidateQueries({ queryKey: ['availability'] })
  }
  const add = useMutation({ mutationFn: () => post<CourtRow>('/admin/courts', { name }), onSuccess: () => { setName(''); refresh() } })
  const change = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<CourtRow> }) => patch<CourtRow>(`/admin/courts/${id}`, body),
    onSuccess: refresh,
  })

  return (
    <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <h2 className="font-display text-lg font-bold">Courts</h2>
      <p className="mt-1 text-sm text-mist/60">Switch a court off for repairs and players can't book it until you switch it back on.</p>
      <ul className="mt-4 space-y-2">
        {courts.data?.map((c) => (
          <li key={c.id} className="flex items-center gap-3">
            <input
              defaultValue={c.name}
              aria-label="Court name"
              onBlur={(e) => e.target.value.trim() && e.target.value !== c.name && change.mutate({ id: c.id, body: { name: e.target.value.trim() } })}
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-night/50 px-3 py-2 outline-none focus:border-lime"
            />
            <button
              role="switch"
              aria-checked={c.active}
              onClick={() => change.mutate({ id: c.id, body: { active: !c.active } })}
              className={`w-28 rounded-xl px-3 py-2 text-sm font-semibold ${c.active ? 'bg-lime/15 text-lime' : 'bg-white/5 text-mist/50'}`}
            >
              {c.active ? 'Open' : 'Closed'}
            </button>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) add.mutate()
        }}
        className="mt-4 flex gap-2"
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New court name" maxLength={40} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-night/50 px-3 py-2 outline-none focus:border-lime" />
        <button className="rounded-xl bg-lime px-4 font-semibold text-night">Add</button>
      </form>
    </section>
  )
}

function Prices() {
  const queries = useQueryClient()
  const saved = useQuery({ queryKey: ['admin-pricing'], queryFn: () => api<PriceRow[]>('/admin/pricing') })
  const [rows, setRows] = useState<PriceRow[] | null>(null)
  const list = rows ?? saved.data ?? []

  const save = useMutation({
    mutationFn: () => put<PriceRow[]>('/admin/pricing', list.map((r) => ({ ...r, start: r.start.slice(0, 5), end: r.end.slice(0, 5) }))),
    onSuccess: () => {
      setRows(null)
      queries.invalidateQueries({ queryKey: ['admin-pricing'] })
      queries.invalidateQueries({ queryKey: ['availability'] })
    },
  })

  const edit = (i: number, change: Partial<PriceRow>) => setRows(list.map((r, k) => (k === i ? { ...r, ...change } : r)))
  const field = 'rounded-lg border border-white/10 bg-night/50 px-2 py-1.5 outline-none focus:border-lime'

  return (
    <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <h2 className="font-display text-lg font-bold">Opening hours and prices</h2>
      <p className="mt-1 text-sm text-mist/60">
        Each row is a block of time with an hourly price. Times not covered by any row are closed.
      </p>

      <ul className="mt-4 space-y-3">
        {list.map((r, i) => (
          <li key={i} className="rounded-2xl border border-white/10 p-3">
            <div className="flex flex-wrap gap-1">
              {DAY_NAMES.map((d, k) => {
                const on = r.days.includes(k + 1)
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => edit(i, { days: on ? r.days.filter((x) => x !== k + 1) : [...r.days, k + 1].sort() })}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${on ? 'bg-lime text-night' : 'bg-white/5 text-mist/50'}`}
                  >
                    {d}
                  </button>
                )
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <input type="time" step={1800} value={r.start.slice(0, 5)} onChange={(e) => edit(i, { start: e.target.value })} className={field} aria-label="Opens" />
              <span className="text-mist/50">to</span>
              <input type="time" step={1800} value={r.end.slice(0, 5)} onChange={(e) => edit(i, { end: e.target.value })} className={field} aria-label="Closes" />
              <label className="flex items-center gap-1 text-mist/70">
                ₹
                <input inputMode="numeric" value={r.pricePerHour} onChange={(e) => edit(i, { pricePerHour: Number(e.target.value.replace(/\D/g, '') || 0) })} className={`${field} w-20`} aria-label="Price per hour" />
                /hr
              </label>
              <input value={r.label ?? ''} onChange={(e) => edit(i, { label: e.target.value })} placeholder="Name, e.g. Evening" maxLength={40} className={`${field} min-w-0 flex-1`} />
              <button type="button" onClick={() => setRows(list.filter((_, k) => k !== i))} className="px-2 text-mist/50 hover:text-coral" aria-label="Remove row">
                ✕
              </button>
            </div>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setRows([...list, { days: [1, 2, 3, 4, 5], start: '06:00', end: '10:00', pricePerHour: 600, label: '' }])}
        className="mt-3 text-sm font-semibold text-lime"
      >
        + Add a time block
      </button>

      {save.error && (
        <p role="alert" className="mt-3 text-sm text-coral">
          {save.error instanceof ApiError ? save.error.message : 'Could not save. Please try again.'}
        </p>
      )}
      <div className="mt-5 flex items-center gap-3">
        <button disabled={!rows || save.isPending} onClick={() => save.mutate()} className="rounded-xl bg-lime px-5 py-2.5 font-semibold text-night disabled:opacity-40">
          {save.isPending ? 'Saving…' : 'Save prices'}
        </button>
        {rows && (
          <button onClick={() => setRows(null)} className="text-sm text-mist/60">
            Undo changes
          </button>
        )}
        {!rows && saved.data && <span className="text-sm text-mist/50">From {rupees(Math.min(...saved.data.map((r) => r.pricePerHour)))} an hour</span>}
      </div>
    </section>
  )
}

/** Sync's pages on District and Hudle, shown on the Book screen for people who prefer those apps. */
function Partners() {
  const queries = useQueryClient()
  const saved = useQuery({ queryKey: ['partners'], queryFn: () => api<PartnerLinks>('/public/partners') })
  const [draft, setDraft] = useState<PartnerLinks | null>(null)
  const v = draft ?? saved.data
  const save = useMutation({
    mutationFn: () => put<PartnerLinks>('/admin/partners', v),
    onSuccess: (data) => {
      setDraft(null)
      queries.setQueryData(['partners'], data)
    },
  })
  if (!v) return null
  const field = 'mt-1.5 w-full rounded-xl border border-white/10 bg-night/50 px-3 py-2 text-sm outline-none focus:border-lime'

  return (
    <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <h2 className="font-display text-lg font-bold">Booking on other apps</h2>
      <p className="mt-1 text-sm text-mist/60">
        Paste the links to Sync&apos;s own pages on District and Hudle. Players see them on the Book screen, next to why booking here is better.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-mist/70">District page</span>
          <input className={field} value={v.districtUrl} onChange={(e) => setDraft({ ...v, districtUrl: e.target.value })} placeholder="https://www.district.in/..." />
        </label>
        <label className="block text-sm">
          <span className="text-mist/70">Hudle page</span>
          <input className={field} value={v.hudleUrl} onChange={(e) => setDraft({ ...v, hudleUrl: e.target.value })} placeholder="https://hudle.in/..." />
        </label>
      </div>
      {save.error && <p role="alert" className="mt-3 text-sm text-coral">{save.error instanceof ApiError ? save.error.message : 'Could not save.'}</p>}
      {draft && (
        <div className="mt-4 flex items-center gap-3">
          <button onClick={() => save.mutate()} disabled={save.isPending} className="club-press rounded-xl bg-lime px-5 py-2.5 font-semibold text-night disabled:opacity-40">
            {save.isPending ? 'Saving…' : 'Save links'}
          </button>
          <button onClick={() => setDraft(null)} className="text-sm text-mist/60">Undo</button>
        </div>
      )}
    </section>
  )
}

/**
 * What one Dink is worth when spent. Earning doesn't change (a game still
 * earns the same number of Dinks), and the new value applies straight away
 * to every Dink players hold. Past bookings and orders keep the discount
 * they got.
 */
function DinkValueSetting() {
  const queries = useQueryClient()
  const saved = useQuery({ queryKey: ['dink-value'], queryFn: () => api<{ paisePerDink: number }>('/public/dinks') })
  const [draft, setDraft] = useState<string | null>(null)
  const current = saved.data?.paisePerDink
  const text = draft ?? (current === undefined ? '' : (current / 100).toFixed(2))
  const paise = Math.round(Number(text) * 100)
  const valid = /^\d{1,3}(\.\d{1,2})?$/.test(text.trim()) && paise >= 1 && paise <= 10_000
  const save = useMutation({
    mutationFn: () => put<{ paisePerDink: number }>('/admin/dinks', { paisePerDink: paise }),
    onSuccess: (data) => {
      setDraft(null)
      queries.setQueryData(['dink-value'], data)
    },
  })
  if (current === undefined) return null

  return (
    <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <h2 className="font-display text-lg font-bold">What a Dink is worth</h2>
      <p className="mt-1 text-sm text-mist/60">
        How much one Dink takes off a booking or a café bill. Players earn the same number of Dinks whatever you set here.
        A change applies straight away to every Dink players already have.
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <label className="block text-sm">
          <span className="text-mist/70">1 Dink =</span>
          <div className="club-field mt-1.5 flex w-40 items-center gap-2 py-0 focus-within:border-lime">
            <span className="text-mist/60">₹</span>
            <input
              className="w-full min-w-0 appearance-none border-0 bg-transparent p-0 py-3 text-cream caret-lime outline-none"
              inputMode="decimal"
              value={text}
              onChange={(e) => setDraft(e.target.value.replace(/[^\d.]/g, '').slice(0, 6))}
              aria-label="Rupees per Dink"
            />
          </div>
        </label>
        <p className="pb-3 text-sm text-mist/65">
          {valid ? <>100 Dinks = {rupees(rupeesFor(100, paise))} · 1,000 Dinks = {rupees(rupeesFor(1000, paise))}</> : 'Enter an amount from ₹0.01 to ₹100.'}
        </p>
      </div>
      {save.error && <p role="alert" className="mt-3 text-sm text-coral">{save.error instanceof ApiError ? save.error.message : 'Could not save.'}</p>}
      {draft !== null && paise !== current && (
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={() => window.confirm(`Make 1 Dink worth ${dinkWorth(paise)} instead of ${dinkWorth(current)}? Every player's Dinks change value straight away.`) && save.mutate()}
            disabled={!valid || save.isPending}
            className="club-press rounded-xl bg-lime px-5 py-2.5 font-semibold text-night disabled:opacity-40"
          >
            {save.isPending ? 'Saving…' : 'Save value'}
          </button>
          <button onClick={() => setDraft(null)} className="text-sm text-mist/60">Undo</button>
        </div>
      )}
    </section>
  )
}
