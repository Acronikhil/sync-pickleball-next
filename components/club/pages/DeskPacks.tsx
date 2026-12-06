'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError, api, post, type Pack, type PackType } from '@/lib/club/api'
import { rupees } from '@/lib/club/time'

interface Member {
  name: string
  phone: string
  packs: Pack[]
  gamesLeft: number
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })

/**
 * Packs at the front desk: look a member up by their number, see their packs,
 * and sell one paid in cash, UPI or card. It's on straight away.
 */
export function DeskPacks() {
  const queries = useQueryClient()
  const types = useQuery({ queryKey: ['pack-types'], queryFn: () => api<PackType[]>('/public/packs') })
  const [phone, setPhone] = useState('')
  const [member, setMember] = useState<Member | null>(null)
  const [typeId, setTypeId] = useState('')
  const [flash, setFlash] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const find = useMutation({
    mutationFn: () => api<Member>(`/staff/packs?phone=${encodeURIComponent(phone)}`),
    onSuccess: (m) => {
      setMember(m)
      setError(null)
    },
    onError: (e) => {
      setMember(null)
      setError(e instanceof ApiError ? e.message : 'Could not look them up.')
    },
  })
  const sell = useMutation({
    mutationFn: (method: string) => post<Pack>('/staff/packs', { phone, typeId, method }),
    onSuccess: (p) => {
      setFlash(`Sold ${p.name} to ${member?.name}. ${p.gamesTotal} games are ready to use.`)
      setTypeId('')
      find.mutate()
      queries.invalidateQueries({ queryKey: ['pack-sales'] })
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not sell the pack.'),
  })

  function lookup(e: FormEvent) {
    e.preventDefault()
    setFlash(null)
    setError(null)
    if (phone.replace(/\D/g, '').length < 10) return setError('Enter their 10 digit mobile number.')
    find.mutate()
  }

  const chosen = types.data?.find((t) => t.id === typeId)

  return (
    <main className="mx-auto max-w-3xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Packs</h1>
      <p className="mt-1 text-sm text-mist/55">Sell a game pack at the desk, or check how many games a member has left.</p>

      <form onSubmit={lookup} noValidate className="mt-6 flex gap-2">
        <div className="club-field flex flex-1 items-center gap-2 py-0 focus-within:border-lime">
          <span className="text-mist/60">+91</span>
          <input className="w-full min-w-0 appearance-none border-0 bg-transparent p-0 py-3 text-cream caret-lime outline-none" inputMode="numeric"
            placeholder="Member's mobile number" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} aria-label="Mobile number" />
        </div>
        <button disabled={find.isPending} className="club-press rounded-xl bg-lime px-5 font-semibold text-night disabled:opacity-50">
          {find.isPending ? 'Looking…' : 'Find'}
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-coral" role="alert">{error}</p>}
      {flash && <p className="mt-3 text-sm text-lime" role="status">{flash}</p>}

      {member && (
        <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-display text-lg font-bold">{member.name}</p>
            <p className="text-sm text-mist/60">{member.gamesLeft} {member.gamesLeft === 1 ? 'game' : 'games'} left</p>
          </div>
          <ul className="mt-2 space-y-1 text-sm text-mist/70">
            {member.packs.filter((p) => p.status === 'ACTIVE').map((p) => (
              <li key={p.id}>
                {p.name}: {p.gamesLeft} of {p.gamesTotal} left{p.expiresAt ? `, use by ${day(p.expiresAt)}` : ''}{!p.usable && ' (ended)'}
              </li>
            ))}
            {member.packs.every((p) => p.status !== 'ACTIVE') && <li className="text-mist/50">No packs yet.</li>}
          </ul>

          <div className="mt-5 border-t border-white/10 pt-4">
            <label className="block text-sm font-semibold text-mist/70">Sell a pack
              <select className="club-field club-select mt-2 w-full" value={typeId} onChange={(e) => setTypeId(e.target.value)}>
                <option value="">Pick a pack</option>
                {types.data?.map((t) => <option key={t.id} value={t.id}>{t.name}: {t.games} games, {rupees(t.price)}</option>)}
              </select>
            </label>
            {chosen && (
              <div className="mt-3">
                <p className="text-sm text-mist/65">Collect {rupees(chosen.price)}, then tap how they paid:</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {['CASH', 'UPI', 'CARD'].map((m) => (
                    <button key={m} type="button" disabled={sell.isPending}
                      onClick={() => window.confirm(`Sell ${chosen.name} to ${member.name} for ${rupees(chosen.price)}, paid by ${m === 'CASH' ? 'cash' : m}?`) && sell.mutate(m)}
                      className="club-press rounded-xl border border-white/15 py-2.5 text-sm font-semibold hover:border-lime disabled:opacity-50">
                      {m === 'CASH' ? 'Cash' : m}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
      <div className="h-16" />
    </main>
  )
}
