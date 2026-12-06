'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError, api, post, type CafeOrder, type Chips } from '@/lib/club/api'
import { rupees } from '@/lib/club/time'
import { dinkUse, dinkWorth, dinksFor, useDinkValue } from '@/lib/club/dinks'

/**
 * Dinks on an order already placed and not paid: pick how many, see the
 * rupees off, and what's left to pay goes down. Covering all of it pays the
 * order. Hidden when there's nothing to pay or no Dinks to use.
 */
export function UseDinksOnOrder({ order: o }: { order: CafeOrder }) {
  const queries = useQueryClient()
  const chips = useQuery({ queryKey: ['chips'], queryFn: () => api<Chips>('/me/chips') })
  const paise = useDinkValue()
  const [open, setOpen] = useState(false)
  const [want, setWant] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const apply = useMutation({
    mutationFn: (dinks: number) => post<CafeOrder>(`/me/cafe/orders/${o.id}/dinks`, { dinks }),
    onSuccess: () => {
      setOpen(false)
      setWant(0)
      queries.invalidateQueries({ queryKey: ['cafe-orders'] })
      queries.invalidateQueries({ queryKey: ['chips'] })
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'That didn’t work. Please try again.'),
  })

  const balance = chips.data?.balance ?? 0
  if (o.paid || o.status === 'CANCELLED' || o.toPay <= 0 || !paise || balance < dinksFor(1, paise)) return null

  const max = Math.min(balance, dinksFor(o.toPay, paise))
  const use = dinkUse(Math.min(want, max), o.toPay, paise)

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setError(null)
          setWant(max)
          setOpen(true)
        }}
        className="mt-3 text-sm font-semibold text-lime underline underline-offset-4"
      >
        Use Dinks to pay less
      </button>
    )
  }

  return (
    <div className="mt-3 rounded-xl border border-lime/25 bg-lime/[0.05] p-3 text-sm">
      <div className="flex items-baseline justify-between">
        <span className="font-semibold text-mist/75">Dinks to use</span>
        <span className="font-display font-bold text-lime tabular-nums">
          {use.dinks} <span className="text-sm font-semibold text-mist/60">= {rupees(use.rupees)} off</span>
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={max}
        value={Math.min(want, max)}
        onChange={(e) => setWant(Number(e.target.value))}
        className="mt-2 w-full accent-[#d8f65a]"
        aria-label="Dinks to use on this order"
      />
      <p className="text-xs text-mist/50">
        You have {balance} Dinks, each worth {dinkWorth(paise)}. Left to pay after: {rupees(o.toPay - use.rupees)}.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={use.dinks === 0 || apply.isPending}
          onClick={() => {
            setError(null)
            apply.mutate(use.dinks)
          }}
          className="club-press rounded-full bg-lime px-4 py-2 font-semibold text-night disabled:opacity-50"
        >
          {apply.isPending ? 'Applying…' : use.rupees === o.toPay ? `Pay it all with ${use.dinks} Dinks` : `Take ${rupees(use.rupees)} off`}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-full px-3 py-2 text-mist/60 hover:text-cream">
          Not now
        </button>
      </div>
      {error && <p className="mt-2 text-coral" role="alert">{error}</p>}
    </div>
  )
}
