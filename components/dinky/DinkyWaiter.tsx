'use client'

import { useEffect, useState } from 'react'
import { DinkyMascot } from '@/components/dinky/DinkyMascot'
import { dinky } from '@/lib/dinky/controller'

export type WaiterNote =
  | { kind: 'added'; name: string; qty: number }
  | { kind: 'removed'; name: string }
  | { kind: 'sent'; number: number }

/**
 * Dinky as the café's waiter. He walks in when the café opens, asks what
 * you'd like, jots each item down on his pad as you add it, and cheers when
 * the order goes off to the kitchen. `note` is the latest thing that happened
 * to the cart; `seq` changes with every note so the same item twice still counts.
 */
export function DinkyWaiter({
  open,
  opens,
  note,
  seq,
}: {
  open: boolean
  /** When the café opens next, for when it's closed. */
  opens?: string
  note: WaiterNote | null
  seq: number
}) {
  const [phase, setPhase] = useState<'arrive' | 'listen' | 'write'>('arrive')

  // Walk in, then wait for the order.
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = window.setTimeout(() => setPhase('listen'), reduced ? 0 : 1300)
    return () => window.clearTimeout(t)
  }, [])

  // Each change to the order: jot it down. A sent order gets a happy hop.
  useEffect(() => {
    if (!note) return
    if (note.kind === 'sent') {
      dinky.request('EXCITED')
      return
    }
    setPhase('write')
    const t = window.setTimeout(() => setPhase('listen'), 950)
    return () => window.clearTimeout(t)
  }, [seq, note])

  // Once the kitchen opens, he'll take it from there.
  const then = open ? 'Anything else?' : opens ? `The kitchen opens at ${opens}.` : 'The kitchen opens soon.'
  const line = !note
    ? open
      ? 'Hi! What can I get you today?'
      : `The kitchen's closed right now.${opens ? ` See you at ${opens}!` : ''}`
    : note.kind === 'added'
      ? `${note.qty > 1 ? note.qty : 'One'} ${note.name}, noted! ${then}`
      : note.kind === 'removed'
        ? `No problem, one less ${note.name}.`
        : `Order #${note.number} is off to the kitchen. Won't be long!`

  return (
    <div className="dinky-waiter-row mt-5 flex items-end gap-3">
      <div className="dinky-waiter-walk w-20 shrink-0 lg:w-24" aria-hidden="true">
        <DinkyMascot waiter={phase} />
      </div>
      <p
        key={line}
        role="status"
        className="club-rise relative mb-6 rounded-2xl rounded-bl-sm border border-white/12 bg-white/[0.06] px-4 py-2.5 text-sm text-cream"
      >
        {line}
      </p>
    </div>
  )
}
