'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError, post, type CafeOrder } from '@/lib/club/api'
import { rupees, timeOf } from '@/lib/club/time'
import { PayOrderOnline } from '@/components/club/PayOnline'
import { UseDinksOnOrder } from '@/components/club/UseDinksOnOrder'

const STEPS = ['PLACED', 'PREPARING', 'READY', 'SERVED'] as const
const STEP_LABEL = { PLACED: 'Sent', PREPARING: 'Making it', READY: 'Ready', SERVED: 'Served' }

const where = (o: CafeOrder) =>
  o.destination === 'PICKUP' ? 'Pick up at the counter' : `To ${o.spot}`

/** A live order: where it is in the kitchen, and a cancel button until they start on it. */
export function OrderTracker({ order: o }: { order: CafeOrder }) {
  const queries = useQueryClient()
  const cancel = useMutation({
    mutationFn: () => post<CafeOrder>(`/me/cafe/orders/${o.id}/cancel`),
    onSuccess: () => {
      queries.invalidateQueries({ queryKey: ['cafe-orders'] })
      queries.invalidateQueries({ queryKey: ['chips'] })
    },
  })
  const at = STEPS.indexOf(o.status as (typeof STEPS)[number])
  const ready = o.status === 'READY'

  return (
    <article className={`club-rise rounded-2xl border p-4 transition-colors ${ready ? 'border-lime bg-lime/10' : 'border-white/10 bg-white/[0.03]'}`}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-display font-bold">
          Order #{o.number}
          {ready && <span className="ml-2 text-lime">is ready!</span>}
        </p>
        <span className="text-xs text-mist/55">{where(o)}</span>
      </div>
      <p className="mt-1 text-sm text-mist/70">
        {o.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}
      </p>
      {o.scheduledFor && o.status === 'PLACED' && (
        <p className="mt-1 text-xs text-lilac">We'll have it ready for {timeOf(o.scheduledFor)}, when your game ends.</p>
      )}

      <ol className="mt-3 grid grid-cols-4 gap-1" aria-label="Order progress">
        {STEPS.map((s, i) => (
          <li key={s} className="text-center">
            <div className={`h-1.5 rounded-full ${i <= at ? 'bg-lime' : 'bg-white/10'} ${i === at && !ready ? 'animate-pulse' : ''}`} />
            <span className={`mt-1 block text-[11px] ${i <= at ? 'text-mist' : 'text-mist/40'}`} aria-current={i === at ? 'step' : undefined}>
              {STEP_LABEL[s]}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="text-mist/65">
          {o.paid ? (o.paidMethod === 'ONLINE' ? 'Paid online' : 'Paid') : `Pay ${rupees(o.toPay)} at the café`}
          {o.chipsUsed > 0 && ` · ${o.chipsUsed} Dinks took ${rupees(o.chipsValue)} off`}
        </span>
        {o.status === 'PLACED' && o.paidMethod !== 'ONLINE' && (
          <button
            onClick={() => confirm('Cancel this order? Any Dinks you used come back to you.') && cancel.mutate()}
            disabled={cancel.isPending}
            className="text-mist/55 underline"
          >
            Cancel
          </button>
        )}
      </div>
      <UseDinksOnOrder order={o} />
      <PayOrderOnline order={o} />
      {cancel.error && (
        <p role="alert" className="mt-2 text-sm text-coral">
          {cancel.error instanceof ApiError ? cancel.error.message : 'Could not cancel.'}
        </p>
      )}
    </article>
  )
}
