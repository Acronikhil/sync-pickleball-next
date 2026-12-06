'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { ApiError, api, patch, post, type CafeOrder, type Menu, type OrderStatus } from '@/lib/club/api'
import { DietMark } from '@/components/club/DietMark'
import { useLiveEvents } from '@/lib/club/live'
import { rupees, timeOf } from '@/lib/club/time'

const NEXT: Partial<Record<OrderStatus, [OrderStatus, string]>> = {
  PLACED: ['PREPARING', 'Accept and start making'],
  PREPARING: ['READY', 'Mark ready'],
  READY: ['SERVED', 'Mark served'],
}

const COLUMNS: { title: string; match: (o: CafeOrder) => boolean }[] = [
  { title: 'New', match: (o) => o.status === 'PLACED' },
  { title: 'Making', match: (o) => o.status === 'PREPARING' },
  { title: 'Ready to go', match: (o) => o.status === 'READY' },
  { title: 'To be paid', match: (o) => o.status === 'SERVED' && !o.paid },
]

/** A short two-note chime, so the kitchen hears new orders. */
function chime() {
  try {
    const ctx = new AudioContext()
    ;[880, 1175].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18)
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.18 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.35)
      osc.connect(gain).connect(ctx.destination)
      osc.start(ctx.currentTime + i * 0.18)
      osc.stop(ctx.currentTime + i * 0.18 + 0.4)
    })
  } catch {
    // No sound available; the screen still updates.
  }
}

/** The kitchen and counter screen. Orders arrive live; one tap moves each one along. */
export function Kitchen() {
  const queries = useQueryClient()
  const board = useQuery({ queryKey: ['kitchen'], queryFn: () => api<CafeOrder[]>('/staff/cafe/orders') })
  const [sound, setSound] = useState(false)
  const [stock, setStock] = useState(false)
  const [live, setLive] = useState(false)
  const seen = useRef<Set<string> | null>(null)

  useLiveEvents('/staff/cafe/stream', async (event) => {
    if (event === 'connected') setLive(true)
    if (event === 'menu') queries.invalidateQueries({ queryKey: ['menu'] })
    if (event !== 'order' && event !== 'connected') return
    const fresh = await queries.fetchQuery({ queryKey: ['kitchen'], queryFn: () => api<CafeOrder[]>('/staff/cafe/orders'), staleTime: 0 })
    const ids = new Set(fresh.map((o) => o.id))
    const isNew = seen.current && fresh.some((o) => o.status === 'PLACED' && !seen.current!.has(o.id))
    seen.current = ids
    if (isNew && sound) chime()
  })

  const act = useMutation({
    mutationFn: ({ id, action, body }: { id: string; action: string; body: unknown }) => post<CafeOrder>(`/staff/cafe/orders/${id}/${action}`, body),
    onSuccess: () => queries.invalidateQueries({ queryKey: ['kitchen'] }),
  })

  const orders = board.data ?? []
  if (seen.current === null && board.data) seen.current = new Set(board.data.map((o) => o.id))

  return (
    <main className="mx-auto max-w-7xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-extrabold">Kitchen</h1>
          <span className={`flex items-center gap-1.5 text-xs ${live ? 'text-lime' : 'text-mist/50'}`}>
            <span className={`size-2 rounded-full ${live ? 'animate-pulse bg-lime' : 'bg-mist/30'}`} />
            {live ? 'Live' : 'Connecting…'}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setSound(!sound)
              if (!sound) chime()
            }}
            aria-pressed={sound}
            className={`rounded-xl border px-3 py-2 text-sm font-semibold ${sound ? 'border-lime text-lime' : 'border-white/15 text-mist/70'}`}
          >
            {sound ? '🔔 Sound on' : '🔕 Sound off'}
          </button>
          <button onClick={() => setStock(!stock)} aria-pressed={stock} className="rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold text-mist/80">
            Sold out switches
          </button>
        </div>
      </div>

      {stock && <StockSwitches />}
      {act.error && (
        <p role="alert" className="mt-4 rounded-xl bg-coral/10 px-4 py-2.5 text-sm text-coral">
          {act.error instanceof ApiError ? act.error.message : 'Something went wrong.'}
        </p>
      )}

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const list = orders.filter(col.match)
          return (
            <section key={col.title} aria-label={col.title} className="rounded-3xl border border-white/10 bg-white/[0.02] p-3">
              <h2 className="flex items-center justify-between px-1 font-display font-bold">
                {col.title}
                <span className="rounded-full bg-white/10 px-2 text-sm">{list.length}</span>
              </h2>
              <ul className="mt-3 space-y-3">
                {list.map((o) => (
                  <Ticket key={o.id} o={o} busy={act.isPending} act={(action, body) => act.mutate({ id: o.id, action, body })} />
                ))}
                {list.length === 0 && <li className="px-1 py-4 text-sm text-mist/35">Nothing here</li>}
              </ul>
            </section>
          )
        })}
      </div>
    </main>
  )
}

function Ticket({ o, busy, act }: { o: CafeOrder; busy: boolean; act: (action: string, body: unknown) => void }) {
  const next = NEXT[o.status]
  const age = Math.round((Date.now() - new Date(o.createdAt).getTime()) / 60000)
  return (
    <li className={`club-slide-up rounded-2xl border p-3 ${o.status === 'PLACED' ? 'border-lime/50 bg-lime/[0.06]' : 'border-white/10 bg-ink'}`}>
      <div className="flex items-baseline justify-between">
        <span className="font-display text-2xl font-extrabold">#{o.number}</span>
        <span className="text-right text-sm font-semibold text-lilac">{o.destination === 'PICKUP' ? 'Pickup' : o.spot}</span>
      </div>
      <p className="text-xs text-mist/55">
        {o.playerName} · {age < 1 ? 'just now' : age < 90 ? `${age} min ago` : age < 36 * 60 ? `${Math.round(age / 60)} hr ago` : `${Math.round(age / 1440)} days ago`}
        {o.scheduledFor && <span className="text-amber-200"> · for {timeOf(o.scheduledFor)}</span>}
      </p>
      <ul className="mt-2 space-y-0.5">
        {o.items.map((i, k) => (
          <li key={k} className="text-base">
            <span className="font-bold">{i.qty} ×</span> {i.name}
            {i.note && <span className="block pl-6 text-xs text-amber-200">{i.note}</span>}
          </li>
        ))}
      </ul>
      {o.note && <p className="mt-2 rounded-lg bg-amber-200/10 px-2 py-1 text-xs text-amber-200">{o.note}</p>}
      <p className="mt-2 text-xs text-mist/55">
        {o.paid ? `Paid${o.paidMethod === 'CHIPS' ? ' with Dinks' : o.paidMethod === 'ONLINE' ? ' online' : ''}` : `Collect ${rupees(o.toPay)}`}
        {o.chipsUsed > 0 && !o.paid && ` (${o.chipsUsed} Dinks used)`}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {next && (
          <button disabled={busy} onClick={() => act('status', { status: next[0] })} className="flex-1 rounded-xl bg-lime py-2.5 font-semibold text-night">
            {next[1]}
          </button>
        )}
        {!o.paid && (o.status === 'SERVED' || o.status === 'READY') && (
          <div className="flex w-full gap-1.5">
            {['CASH', 'UPI', 'CARD'].map((m) => (
              <button key={m} disabled={busy} onClick={() => act('settle', { method: m })} className="flex-1 rounded-lg border border-white/15 py-1.5 text-xs font-semibold">
                Paid {m === 'CASH' ? 'cash' : m}
              </button>
            ))}
          </div>
        )}
        {o.status !== 'SERVED' && (
          <button
            disabled={busy}
            onClick={() => {
              const ask = o.paidMethod === 'ONLINE'
                ? `This order was paid online, so give ${rupees(o.toPay)} back to the player. Why is it cancelled? They will see this.`
                : 'Why is this order cancelled? The player will see this.'
              const reason = prompt(ask, 'Sorry, we ran out of an item.')
              if (reason !== null) act('cancel', { reason })
            }}
            className="px-2 text-xs text-mist/45 underline"
          >
            Cancel
          </button>
        )}
      </div>
    </li>
  )
}

function StockSwitches() {
  const queries = useQueryClient()
  const menu = useQuery({ queryKey: ['menu'], queryFn: () => api<Menu>('/public/menu') })
  const flip = useMutation({
    mutationFn: ({ id, inStock }: { id: string; inStock: boolean }) => patch(`/staff/cafe/items/${id}/stock`, { inStock }),
    onSuccess: () => queries.invalidateQueries({ queryKey: ['menu'] }),
  })
  return (
    <section className="mt-4 grid gap-2 rounded-3xl border border-white/10 p-4 sm:grid-cols-2 lg:grid-cols-3">
      {menu.data?.categories.flatMap((c) => c.items).map((i) => (
        <button
          key={i.id}
          role="switch"
          aria-checked={i.inStock}
          onClick={() => flip.mutate({ id: i.id, inStock: !i.inStock })}
          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm ${i.inStock ? 'border-white/10' : 'border-coral/40 bg-coral/10'}`}
        >
          <span className="flex items-center gap-2">
            <DietMark diet={i.diet} />
            {i.name}
          </span>
          <span className={`text-xs font-semibold ${i.inStock ? 'text-lime' : 'text-coral'}`}>{i.inStock ? 'In stock' : 'Sold out'}</span>
        </button>
      ))}
    </section>
  )
}
