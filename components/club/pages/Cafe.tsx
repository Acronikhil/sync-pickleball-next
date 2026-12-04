'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ApiError, api, assetUrl, post, type Booking, type CafeOrder, type Chips, type Menu, type MenuItem } from '@/lib/club/api'
import { DietMark } from '@/components/club/DietMark'
import { OrderTracker } from '@/components/club/OrderTracker'
import { useLiveEvents } from '@/lib/club/live'
import { clock, rupees, timeOf } from '@/lib/club/time'

type Cart = Record<string, number>
type Where = 'COURT' | 'TABLE' | 'PICKUP'

/** The café: browse the menu, fill a cart, and order to your court, a table or the counter. */
export function Cafe() {
  const queries = useQueryClient()
  const params = useSearchParams()
  const tableFromQr = Number(params.get('table')) || null
  const menu = useQuery({ queryKey: ['menu'], queryFn: () => api<Menu>('/public/menu') })
  const orders = useQuery({ queryKey: ['cafe-orders'], queryFn: () => api<CafeOrder[]>('/me/cafe/orders') })
  const [cart, setCart] = useState<Cart>({})
  const [checkout, setCheckout] = useState(false)
  const [tab, setTab] = useState<string | null>(null)

  // Order status and menu changes arrive live.
  useLiveEvents('/me/stream', (event) => {
    if (event === 'order' || event === 'connected') queries.invalidateQueries({ queryKey: ['cafe-orders'] })
    if (event === 'menu' || event === 'connected') queries.invalidateQueries({ queryKey: ['menu'] })
    if (event === 'order') queries.invalidateQueries({ queryKey: ['chips'] })
  })

  const items = useMemo(() => {
    const all = new Map<string, MenuItem>()
    menu.data?.categories.forEach((c) => c.items.forEach((i) => all.set(i.id, i)))
    return all
  }, [menu.data])
  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ item: items.get(id)!, qty }))
    .filter((l) => l.item)
  const count = lines.reduce((n, l) => n + l.qty, 0)
  const total = lines.reduce((n, l) => n + l.qty * l.item.price, 0)
  const active = (orders.data ?? []).filter((o) => o.status !== 'SERVED' && o.status !== 'CANCELLED')

  const change = (id: string, by: number) =>
    setCart((c) => {
      const next = Math.max(0, Math.min(20, (c[id] ?? 0) + by))
      const copy = { ...c }
      if (next === 0) delete copy[id]
      else copy[id] = next
      return copy
    })

  const m = menu.data
  const shown = m?.categories.filter((c) => !tab || c.id === tab) ?? []

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold lg:text-3xl">Sync Café</h1>
          {m && (
            <p className="mt-1 text-sm text-mist/60">
              {m.openNow ? `Open till ${clock(m.closes)}` : `Opens ${clock(m.opens)} to ${clock(m.closes)}`}
              {tableFromQr && ` · Table ${tableFromQr}`}
            </p>
          )}
        </div>
        {m && (
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${m.openNow ? 'bg-lime/15 text-lime' : 'bg-coral/15 text-coral'}`}>
            {m.openNow ? 'Taking orders' : 'Closed now'}
          </span>
        )}
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8">
      <div className="min-w-0">
      {active.length > 0 && (
        <section className="mt-6 grid gap-3 xl:grid-cols-2" aria-label="Your orders">
          {active.map((o) => (
            <OrderTracker key={o.id} order={o} />
          ))}
        </section>
      )}

      {/* Category tabs */}
      {m && (
        <div className="sticky top-[57px] z-10 -mx-5 mt-6 flex gap-2 overflow-x-auto bg-night/90 px-5 py-3 backdrop-blur lg:top-0 lg:mx-0 lg:rounded-2xl lg:px-3">
          {[{ id: null, name: 'All' }, ...m.categories].map((c) => (
            <button
              key={c.id ?? 'all'}
              onClick={() => setTab(c.id)}
              aria-pressed={tab === c.id}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold ${
                tab === c.id ? 'border-lime bg-lime text-night' : 'border-white/15 text-mist/75'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {menu.isLoading && <p className="mt-6 text-mist/50">Loading the menu…</p>}
      {shown.map((c) => (
        <section key={c.id} className="mt-6">
          <h2 className="font-display text-lg font-bold">{c.name}</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {c.items.map((item) => (
              <li key={item.id} className={`flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 ${item.inStock ? '' : 'opacity-50'}`}>
                {item.photoUrl ? (
                  <img src={assetUrl(item.photoUrl)} alt="" loading="lazy" className="size-20 shrink-0 rounded-xl object-cover" />
                ) : (
                  <div className="grid size-20 shrink-0 place-items-center rounded-xl bg-plum text-2xl" aria-hidden>☕</div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-2">
                    <DietMark diet={item.diet} />
                    <p className="font-semibold leading-tight">{item.name}</p>
                  </div>
                  {item.description && <p className="mt-0.5 line-clamp-2 text-xs text-mist/55">{item.description}</p>}
                  <div className="mt-1 flex flex-wrap gap-1">
                    {item.tags.map((t) => (
                      <span key={t} className="rounded-full bg-lilac/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-lilac">{t}</span>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-display font-bold">{rupees(item.price)}</span>
                    {!item.inStock ? (
                      <span className="text-xs font-semibold text-coral">Sold out</span>
                    ) : cart[item.id] ? (
                      <div className="flex items-center gap-3 rounded-full bg-lime px-1 text-night">
                        <button onClick={() => change(item.id, -1)} className="size-8 text-lg font-bold" aria-label={`One less ${item.name}`}>−</button>
                        <span className="min-w-4 text-center font-bold">{cart[item.id]}</span>
                        <button onClick={() => change(item.id, 1)} className="size-8 text-lg font-bold" aria-label={`One more ${item.name}`}>+</button>
                      </div>
                    ) : (
                      <button onClick={() => change(item.id, 1)} className="rounded-full border border-lime px-4 py-1 text-sm font-semibold text-lime">
                        Add
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      </div>

      {/* Desktop: the cart stays in view on the right */}
      <aside className="sticky top-8 mt-6 hidden rounded-3xl border border-white/10 bg-white/[0.03] p-5 lg:block" aria-label="Cart">
        <h2 className="font-display text-lg font-bold">Your cart</h2>
        {count === 0 ? (
          <p className="mt-3 text-sm text-mist/55">Nothing yet. Tap Add on anything you fancy.</p>
        ) : (
          <>
            <ul className="mt-3 divide-y divide-white/5 text-sm">
              {lines.map(({ item, qty }) => (
                <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="min-w-0 truncate">{qty} × {item.name}</span>
                  <span className="shrink-0 tabular-nums">{rupees(item.price * qty)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between border-t border-white/10 pt-3 font-display font-bold">
              <span>Total</span>
              <span>{rupees(total)}</span>
            </div>
            <button onClick={() => setCheckout(true)} className="mt-4 w-full rounded-xl bg-lime py-3 font-semibold text-night transition hover:-translate-y-0.5">
              Review and order
            </button>
          </>
        )}
      </aside>
      </div>

      {count > 0 && !checkout && (
        <button
          onClick={() => setCheckout(true)}
          className="fixed inset-x-4 bottom-24 z-20 mx-auto flex max-w-xl lg:hidden items-center justify-between rounded-2xl bg-lime px-5 py-3.5 font-semibold text-night shadow-[0_10px_40px_rgb(216_246_90/0.35)]"
        >
          <span>{count} {count === 1 ? 'item' : 'items'} · {rupees(total)}</span>
          <span>View cart ›</span>
        </button>
      )}

      {checkout && (
        <Checkout
          lines={lines}
          total={total}
          menu={m!}
          tableFromQr={tableFromQr}
          onChange={change}
          onClose={() => setCheckout(false)}
          onPlaced={() => {
            setCart({})
            setCheckout(false)
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
      )}
    </main>
  )
}

function Checkout({ lines, total, menu, tableFromQr, onChange, onClose, onPlaced }: {
  lines: { item: MenuItem; qty: number }[]
  total: number
  menu: Menu
  tableFromQr: number | null
  onChange: (id: string, by: number) => void
  onClose: () => void
  onPlaced: () => void
}) {
  const queries = useQueryClient()
  const chips = useQuery({ queryKey: ['chips'], queryFn: () => api<Chips>('/me/chips') })
  const bookings = useQuery({ queryKey: ['bookings'], queryFn: () => api<Booking[]>('/me/bookings') })
  const now = Date.now()
  const games = (bookings.data ?? []).filter(
    (b) => b.courtId && (b.status === 'CONFIRMED' || b.status === 'PLAYED') && new Date(b.endsAt).getTime() > now && new Date(b.startsAt).getTime() < now + 12 * 3600_000,
  )
  const [where, setWhere] = useState<Where>(tableFromQr ? 'TABLE' : 'PICKUP')
  const [table, setTable] = useState(tableFromQr ?? 1)
  const [gameId, setGameId] = useState<string | null>(null)
  const [afterGame, setAfterGame] = useState(false)
  const [useChips, setUseChips] = useState(0)
  const [note, setNote] = useState('')
  const game = games.find((g) => g.id === gameId) ?? games[0]
  const maxChips = Math.min(chips.data?.balance ?? 0, total)
  const chipsUsed = Math.min(useChips, maxChips)

  const place = useMutation({
    mutationFn: () =>
      post<CafeOrder>('/me/cafe/orders', {
        items: lines.map((l) => ({ itemId: l.item.id, qty: l.qty })),
        destination: where,
        table: where === 'TABLE' ? table : undefined,
        bookingId: where === 'COURT' || afterGame ? game?.id : undefined,
        afterGame: afterGame && !!game,
        chips: chipsUsed,
        note: note || undefined,
      }),
    onSuccess: () => {
      queries.invalidateQueries({ queryKey: ['cafe-orders'] })
      queries.invalidateQueries({ queryKey: ['chips'] })
      onPlaced()
    },
    onError: () => queries.invalidateQueries({ queryKey: ['menu'] }),
  })

  const option = (on: boolean) => `flex-1 rounded-xl border py-2.5 text-sm font-semibold ${on ? 'border-lime bg-lime text-night' : 'border-white/15'}`

  return (
    <div className="fixed inset-0 z-30 flex items-end bg-night/70 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-label="Your order">
      <div className="mx-auto max-h-[92svh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-white/10 bg-ink p-5 pb-8 sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold">Your order</h2>
          <button onClick={onClose} className="text-sm text-mist/60">Keep browsing</button>
        </div>

        <ul className="mt-4 divide-y divide-white/5">
          {lines.map(({ item, qty }) => (
            <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <DietMark diet={item.diet} />
                <span className="truncate">{item.name}</span>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <div className="flex items-center gap-2 rounded-full border border-white/15 px-1">
                  <button onClick={() => onChange(item.id, -1)} className="size-7" aria-label={`One less ${item.name}`}>−</button>
                  <span className="min-w-4 text-center text-sm font-bold">{qty}</span>
                  <button onClick={() => onChange(item.id, 1)} className="size-7" aria-label={`One more ${item.name}`}>+</button>
                </div>
                <span className="w-16 text-right">{rupees(item.price * qty)}</span>
              </div>
            </li>
          ))}
        </ul>

        <h3 className="mt-5 text-sm font-semibold text-mist/70">Where should we bring it?</h3>
        <div className="mt-2 flex gap-2">
          <button onClick={() => setWhere('COURT')} disabled={games.length === 0} className={`${option(where === 'COURT')} disabled:opacity-35`}>My court</button>
          <button onClick={() => setWhere('TABLE')} className={option(where === 'TABLE')}>A table</button>
          <button onClick={() => setWhere('PICKUP')} className={option(where === 'PICKUP')}>I'll pick up</button>
        </div>
        {games.length === 0 && <p className="mt-1.5 text-xs text-mist/45">Court delivery is for games you've booked today.</p>}
        {where === 'TABLE' && (
          <label className="mt-3 flex items-center gap-3 text-sm">
            Table number
            <select value={table} onChange={(e) => setTable(Number(e.target.value))} className="rounded-lg border border-white/15 bg-night px-3 py-2">
              {Array.from({ length: menu.tables }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        )}

        {games.length > 0 && (
          <>
            {games.length > 1 && (where === 'COURT' || afterGame) && (
              <select value={game?.id} onChange={(e) => setGameId(e.target.value)} className="mt-3 w-full rounded-lg border border-white/15 bg-night px-3 py-2 text-sm">
                {games.map((g) => <option key={g.id} value={g.id}>{g.courtName}, {timeOf(g.startsAt)} to {timeOf(g.endsAt)}</option>)}
              </select>
            )}
            <h3 className="mt-5 text-sm font-semibold text-mist/70">When?</h3>
            <div className="mt-2 flex gap-2">
              <button onClick={() => setAfterGame(false)} className={option(!afterGame)}>Now</button>
              <button onClick={() => setAfterGame(true)} className={option(afterGame)}>
                When my game ends{game ? ` (${timeOf(game.endsAt)})` : ''}
              </button>
            </div>
          </>
        )}

        <label className="mt-5 block text-sm">
          <span className="font-semibold text-mist/70">Anything we should know?</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Less sugar, no onions…" className="mt-2 w-full rounded-xl border border-white/15 bg-night px-3 py-2.5 outline-none focus:border-lime" />
        </label>

        {maxChips > 0 && (
          <div className="mt-5">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold text-mist/70">Pay with chips</span>
              <span className="font-display font-bold text-lime">{chipsUsed}</span>
            </div>
            <input type="range" min={0} max={maxChips} value={chipsUsed} onChange={(e) => setUseChips(Number(e.target.value))} className="mt-2 w-full accent-[#d8f65a]" aria-label="Chips to use" />
            <div className="flex justify-between text-xs text-mist/45">
              <span>You have {chips.data?.balance} chips</span>
              <button type="button" onClick={() => setUseChips(maxChips)} className="text-lime">Use {maxChips}</button>
            </div>
          </div>
        )}

        <div className="mt-5 space-y-1 border-t border-white/10 pt-4 text-sm">
          <div className="flex justify-between text-mist/70"><span>Total</span><span>{rupees(total)}</span></div>
          {chipsUsed > 0 && <div className="flex justify-between text-mist/70"><span>Chips</span><span>−{rupees(chipsUsed)}</span></div>}
          <div className="flex justify-between font-display text-base font-bold">
            <span>{total - chipsUsed === 0 ? 'Fully paid with chips' : 'Pay at the café'}</span>
            <span>{rupees(total - chipsUsed)}</span>
          </div>
        </div>

        {!menu.openNow && !afterGame && <p className="mt-3 text-sm text-coral">The café is closed right now, so orders can't go through.</p>}
        {place.error && (
          <p role="alert" className="mt-3 text-sm text-coral">
            {place.error instanceof ApiError ? place.error.message : 'Could not place the order. Please try again.'}
          </p>
        )}
        <button
          disabled={place.isPending || lines.length === 0 || (where === 'COURT' && !game)}
          onClick={() => place.mutate()}
          className="mt-4 w-full rounded-xl bg-lime py-3.5 font-semibold text-night transition hover:-translate-y-0.5 disabled:opacity-50"
        >
          {place.isPending ? 'Sending to the kitchen…' : 'Place order'}
        </button>
      </div>
    </div>
  )
}
