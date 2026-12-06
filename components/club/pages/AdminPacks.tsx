'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError, api, patch, post, type Coach, type PackSale, type PackType } from '@/lib/club/api'
import { rupees } from '@/lib/club/time'

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })

const digits = (v: string, n: number) => v.replace(/\D/g, '').slice(0, n)

/** Admin: the packs on sale, the club's coaches, and recent pack sales. */
export function AdminPacks() {
  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Packs and coaching</h1>
      <p className="mt-1 text-sm text-mist/55">
        Prepaid game packs members can buy online or at the desk, and the coaches whose lessons members book.
      </p>
      <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:items-start">
        <PackTypes />
        <Coaches />
      </div>
      <Sales />
      <div className="h-16" />
    </main>
  )
}

function PackTypes() {
  const queries = useQueryClient()
  const list = useQuery({ queryKey: ['admin-pack-types'], queryFn: () => api<PackType[]>('/admin/packs/types') })
  const [f, setF] = useState({ name: '', games: '10', price: '7000', validDays: '90' })
  const [error, setError] = useState<string | null>(null)
  const refresh = () => {
    queries.invalidateQueries({ queryKey: ['admin-pack-types'] })
    queries.invalidateQueries({ queryKey: ['pack-types'] })
  }
  const add = useMutation({
    mutationFn: () => post('/admin/packs/types', { name: f.name, games: Number(f.games), price: Number(f.price), validDays: Number(f.validDays) }),
    onSuccess: () => {
      setF({ ...f, name: '' })
      refresh()
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not save.'),
  })
  const toggle = useMutation({
    mutationFn: (t: PackType) => patch(`/admin/packs/types/${t.id}`, { active: !t.active }),
    onSuccess: refresh,
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!f.name.trim()) return setError('Give the pack a name, for example "10 games".')
    add.mutate()
  }
  const games = Number(f.games) || 0
  const price = Number(f.price) || 0

  return (
    <section className="rounded-3xl border border-white/10 bg-[#120c25] p-5">
      <h2 className="font-display text-lg font-bold">Game packs</h2>
      <p className="mt-1 text-sm text-mist/55">A game is an hour on any court. Changing a pack later doesn&apos;t change packs already sold.</p>
      <ul className="mt-4 space-y-2">
        {list.data?.map((t) => (
          <li key={t.id} className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${t.active ? 'border-white/10 bg-white/[0.03]' : 'border-white/5 opacity-60'}`}>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-cream">{t.name}</span>
              <span className="block text-xs text-mist/55">
                {t.games} games · {rupees(t.price)} ({rupees(Math.round(t.price / t.games))} a game) · {t.validDays} days
              </span>
            </span>
            <button type="button" onClick={() => toggle.mutate(t)} disabled={toggle.isPending}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${t.active ? 'bg-lime/15 text-lime' : 'bg-white/10 text-mist/70'}`}>
              {t.active ? 'On sale' : 'Off sale'}
            </button>
          </li>
        ))}
        {list.data?.length === 0 && <li className="text-sm text-mist/50">No packs yet.</li>}
      </ul>
      <form onSubmit={submit} noValidate className="mt-5 space-y-3 border-t border-white/10 pt-4">
        <p className="text-sm font-semibold text-mist/70">New pack</p>
        <input className="club-field w-full" maxLength={60} placeholder="10 games" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Pack name" />
        <div className="grid grid-cols-3 gap-2">
          <label className="text-xs text-mist/60">Games
            <input className="club-field mt-1 w-full" inputMode="numeric" value={f.games} onChange={(e) => setF({ ...f, games: digits(e.target.value, 3) })} />
          </label>
          <label className="text-xs text-mist/60">Price (₹)
            <input className="club-field mt-1 w-full" inputMode="numeric" value={f.price} onChange={(e) => setF({ ...f, price: digits(e.target.value, 6) })} />
          </label>
          <label className="text-xs text-mist/60">Valid for (days)
            <input className="club-field mt-1 w-full" inputMode="numeric" value={f.validDays} onChange={(e) => setF({ ...f, validDays: digits(e.target.value, 3) })} />
          </label>
        </div>
        {games > 0 && price > 0 && <p className="text-xs text-mist/55">That&apos;s {rupees(Math.round(price / games))} a game.</p>}
        {error && <p className="text-sm text-coral" role="alert">{error}</p>}
        <button disabled={add.isPending} className="club-press w-full rounded-xl bg-lime py-2.5 font-semibold text-night disabled:opacity-50">
          {add.isPending ? 'Saving…' : 'Put it on sale'}
        </button>
      </form>
    </section>
  )
}

function Coaches() {
  const queries = useQueryClient()
  const list = useQuery({ queryKey: ['admin-coaches'], queryFn: () => api<Coach[]>('/admin/coaches') })
  const [f, setF] = useState({ name: '', specialty: '', bio: '' })
  const [error, setError] = useState<string | null>(null)
  const refresh = () => {
    queries.invalidateQueries({ queryKey: ['admin-coaches'] })
    queries.invalidateQueries({ queryKey: ['coaches'] })
  }
  const add = useMutation({
    mutationFn: () => post('/admin/coaches', f),
    onSuccess: () => {
      setF({ name: '', specialty: '', bio: '' })
      refresh()
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not save.'),
  })
  const toggle = useMutation({
    mutationFn: (c: Coach) => patch(`/admin/coaches/${c.id}`, { active: !c.active }),
    onSuccess: refresh,
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (f.name.trim().length < 2) return setError("Add the coach's name.")
    add.mutate()
  }

  return (
    <section className="rounded-3xl border border-white/10 bg-[#120c25] p-5">
      <h2 className="font-display text-lg font-bold">Coaches</h2>
      <p className="mt-1 text-sm text-mist/55">
        Lessons and clinics are made at Front desk, Event desk, as type Coaching (one spot for a private lesson).
      </p>
      <ul className="mt-4 space-y-2">
        {list.data?.map((c) => (
          <li key={c.id} className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${c.active ? 'border-white/10 bg-white/[0.03]' : 'border-white/5 opacity-60'}`}>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-cream">{c.name}</span>
              {c.specialty && <span className="block text-xs text-lime">{c.specialty}</span>}
            </span>
            <button type="button" onClick={() => toggle.mutate(c)} disabled={toggle.isPending}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${c.active ? 'bg-lime/15 text-lime' : 'bg-white/10 text-mist/70'}`}>
              {c.active ? 'Coaching' : 'Not coaching'}
            </button>
          </li>
        ))}
        {list.data?.length === 0 && <li className="text-sm text-mist/50">No coaches yet.</li>}
      </ul>
      <form onSubmit={submit} noValidate className="mt-5 space-y-3 border-t border-white/10 pt-4">
        <p className="text-sm font-semibold text-mist/70">Add a coach</p>
        <input className="club-field w-full" maxLength={80} placeholder="Coach Rhea" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Coach name" />
        <input className="club-field w-full" maxLength={80} placeholder="Beginners and kids (optional)" value={f.specialty} onChange={(e) => setF({ ...f, specialty: e.target.value })} aria-label="What they teach" />
        <textarea className="club-field w-full" rows={2} maxLength={600} placeholder="A line or two players will see (optional)" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} aria-label="About the coach" />
        {error && <p className="text-sm text-coral" role="alert">{error}</p>}
        <button disabled={add.isPending} className="club-press w-full rounded-xl bg-lime py-2.5 font-semibold text-night disabled:opacity-50">
          {add.isPending ? 'Saving…' : 'Add coach'}
        </button>
      </form>
    </section>
  )
}

function Sales() {
  const sales = useQuery({ queryKey: ['pack-sales'], queryFn: () => api<PackSale[]>('/admin/packs/sales') })
  if (!sales.data || sales.data.length === 0) return null
  const total = sales.data.reduce((s, x) => s + x.price, 0)
  return (
    <section className="mt-8">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-lg font-bold">Recent pack sales</h2>
        <span className="text-sm text-mist/60">{rupees(total)} in the last {sales.data.length}</span>
      </div>
      <ul className="mt-3 divide-y divide-white/8 rounded-2xl border border-white/10 bg-white/[0.03]">
        {sales.data.map((s) => (
          <li key={s.id} className="flex items-center gap-3 px-4 py-3 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-cream">{s.player ?? 'Member'} · {s.name}</span>
              <span className="block text-xs text-mist/55">
                {when(s.paidAt)} · {s.paidVia === 'ONLINE' ? 'paid online' : `paid by ${s.paidVia === 'CASH' ? 'cash' : s.paidVia}`}{s.soldBy ? `, sold by ${s.soldBy}` : ''}
              </span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">{rupees(s.price)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
