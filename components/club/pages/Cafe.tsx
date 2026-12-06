'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ApiError, api, assetUrl, post, type Booking, type CafeOrder, type Chips, type Menu, type MenuItem } from '@/lib/club/api'
import { DietMark } from '@/components/club/DietMark'
import { MacroLine, MacroTotals, isHighProtein } from '@/components/club/Macros'
import { OrderTracker } from '@/components/club/OrderTracker'
import { Select } from '@/components/club/Select'
import { Sheet } from '@/components/club/Sheet'
import { BallLoader, Celebrate } from '@/components/club/motion'
import { DinkyWaiter, type WaiterNote } from '@/components/dinky/DinkyWaiter'
import { useLiveEvents } from '@/lib/club/live'
import { clock, rupees, timeOf } from '@/lib/club/time'
import { dinkUse, dinkWorth, dinksFor, useDinkValue } from '@/lib/club/dinks'

type Cart = Record<string, number>
type Where = 'COURT' | 'TABLE' | 'PICKUP'
type Sort = 'menu' | 'protein' | 'calories' | 'price'

const SORTS: { value: Sort; label: string }[] = [
  { value: 'menu', label: 'Menu order' },
  { value: 'protein', label: 'Most protein' },
  { value: 'calories', label: 'Fewest calories' },
  { value: 'price', label: 'Price, low to high' },
]

function sortItems(items: MenuItem[], sort: Sort) {
  const list = [...items]
  if (sort === 'protein') list.sort((a, b) => (b.nutrition?.protein ?? -1) - (a.nutrition?.protein ?? -1))
  if (sort === 'calories') list.sort((a, b) => (a.nutrition?.calories ?? 1e9) - (b.nutrition?.calories ?? 1e9))
  if (sort === 'price') list.sort((a, b) => a.price - b.price)
  return list
}

/** The café: browse the menu, fill a cart, and order to your court, a table or the counter. */
export function Cafe() {
  const queries = useQueryClient()
  const params = useSearchParams()
  const tableFromQr = Number(params.get('table')) || null
  // A court's QR code: deliver to that court, for the player who has a game on it.
  const courtFromQr = params.get('court')
  const menu = useQuery({ queryKey: ['menu'], queryFn: () => api<Menu>('/public/menu') })
  const orders = useQuery({ queryKey: ['cafe-orders'], queryFn: () => api<CafeOrder[]>('/me/cafe/orders') })
  const [cart, setCart] = useState<Cart>({})
  const [checkout, setCheckout] = useState(false)
  const [tab, setTab] = useState<string | null>(null)
  const [highProtein, setHighProtein] = useState(false)
  const [sort, setSort] = useState<Sort>('menu')
  const [sent, setSent] = useState<CafeOrder | null>(null)
  const [bump, setBump] = useState(0)
  // What Dinky the waiter last heard about the order.
  const [note, setNote] = useState<{ note: WaiterNote; seq: number } | null>(null)
  const tell = (n: WaiterNote) => setNote((prev) => ({ note: n, seq: (prev?.seq ?? 0) + 1 }))

  // Order status and menu changes arrive live.
  useLiveEvents('/me/stream', (event) => {
    if (event === 'order' || event === 'connected') queries.invalidateQueries({ queryKey: ['cafe-orders'] })
    if (event === 'menu' || event === 'connected') queries.invalidateQueries({ queryKey: ['menu'] })
    if (event === 'order') queries.invalidateQueries({ queryKey: ['chips'] })
  })

  // "Order sent" shows for a few seconds, then gets out of the way.
  useEffect(() => {
    if (!sent) return
    const t = setTimeout(() => setSent(null), 4200)
    return () => clearTimeout(t)
  }, [sent])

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

  const change = (id: string, by: number) => {
    const item = items.get(id)
    const now = Math.max(0, Math.min(20, (cart[id] ?? 0) + by))
    if (item && now !== (cart[id] ?? 0)) tell(by > 0 ? { kind: 'added', name: item.name, qty: now } : { kind: 'removed', name: item.name })
    setCart((c) => {
      const next = Math.max(0, Math.min(20, (c[id] ?? 0) + by))
      const copy = { ...c }
      if (next === 0) delete copy[id]
      else copy[id] = next
      return copy
    })
    if (by > 0) setBump((b) => b + 1)
  }

  const m = menu.data
  const visible = (m?.categories ?? [])
    .filter((c) => !tab || c.id === tab)
    .map((c) => ({ ...c, items: c.items.filter((i) => !highProtein || isHighProtein(i)) }))
  // Menu order keeps the café's categories. Any other sort is one list across them all,
  // so "Most protein" really puts the most protein first.
  const sections =
    sort === 'menu'
      ? visible.filter((c) => c.items.length > 0)
      : [{ id: 'sorted', name: SORTS.find((s) => s.value === sort)!.label, items: sortItems(visible.flatMap((c) => c.items), sort) }].filter(
          (c) => c.items.length > 0,
        )

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="club-rise flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold lg:text-3xl">Sync Café</h1>
          <p className="mt-1 text-sm text-mist/60">
            Refuel after your game. Protein, carbs and fat are shown for each item.
            {m && (
              <span className="block">
                {m.openNow ? `Open till ${clock(m.closes)}` : `Opens ${clock(m.opens)} to ${clock(m.closes)}`}
                {tableFromQr && ` · Table ${tableFromQr}`}
                {!tableFromQr && courtFromQr && ' · Ordering from the court'}
              </span>
            )}
          </p>
        </div>
        {m && (
          <span className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${m.openNow ? 'bg-lime/15 text-lime' : 'bg-coral/15 text-coral'}`}>
            <span className={`size-1.5 rounded-full ${m.openNow ? 'animate-pulse bg-lime' : 'bg-coral'}`} aria-hidden />
            {m.openNow ? 'Taking orders' : 'Closed now'}
          </span>
        )}
      </div>

      {m && <DinkyWaiter open={m.openNow} opens={clock(m.opens)} note={note?.note ?? null} seq={note?.seq ?? 0} />}

      {sent && (
        <div role="status" className="club-slide-up mt-5 flex items-center gap-4 rounded-3xl border border-lime/40 bg-lime/10 p-4">
          <div className="-my-6 shrink-0 scale-75"><Celebrate /></div>
          <div>
            <p className="font-display text-lg font-bold text-lime">Order #{sent.number} is with the kitchen</p>
            <p className="text-sm text-mist/70">We&apos;ll show each step below as it happens.</p>
          </div>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8">
        <div className="min-w-0">
          {active.length > 0 && (
            <section className="club-stagger mt-6 grid gap-3 xl:grid-cols-2" aria-label="Your orders">
              {active.map((o) => (
                <OrderTracker key={o.id} order={o} />
              ))}
            </section>
          )}

          {/* Categories, high-protein filter and sort */}
          {m && (
            <div className="sticky top-[57px] z-10 -mx-5 mt-6 space-y-2 bg-night/90 px-5 py-3 backdrop-blur lg:top-0 lg:mx-0 lg:rounded-2xl lg:px-3">
              <div className="flex gap-2 overflow-x-auto">
                {[{ id: null, name: 'All' }, ...m.categories].map((c) => (
                  <button
                    key={c.id ?? 'all'}
                    onClick={() => setTab(c.id)}
                    aria-pressed={tab === c.id}
                    className={`club-press shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
                      tab === c.id ? 'border-lime bg-lime text-night' : 'border-white/15 text-mist/75 hover:border-white/35'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setHighProtein((v) => !v)}
                  aria-pressed={highProtein}
                  className={`club-press flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${
                    highProtein ? 'border-lime bg-lime/15 text-lime' : 'border-white/15 text-mist/75 hover:border-white/35'
                  }`}
                >
                  <span aria-hidden>💪</span> High protein
                </button>
                <Select label="Sort the menu" value={sort} options={SORTS} onChange={setSort} className="ml-auto w-48" />
              </div>
            </div>
          )}

          {menu.isLoading && <BallLoader label="Loading the menu" />}
          {m && sections.length === 0 && (
            <p className="mt-8 text-center text-mist/55">Nothing matches. Try turning off the high protein filter.</p>
          )}
          {sections.map((c) => (
            <section key={c.id} className="mt-6">
              <h2 className="font-display text-lg font-bold">{c.name}</h2>
              <ul className="club-stagger mt-3 grid gap-3 sm:grid-cols-2">
                {c.items.map((item) => (
                  <li
                    key={item.id}
                    className={`group flex gap-3 rounded-2xl border bg-white/[0.03] p-3 transition-all duration-200 ${
                      cart[item.id] ? 'border-lime/50' : 'border-white/10 hover:-translate-y-0.5 hover:border-white/25'
                    } ${item.inStock ? '' : 'opacity-50'}`}
                  >
                    {item.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={assetUrl(item.photoUrl)} alt="" loading="lazy" className="size-20 shrink-0 rounded-xl object-cover transition-transform duration-300 group-hover:scale-105" />
                    ) : (
                      <div className="grid size-20 shrink-0 place-items-center rounded-xl bg-plum text-2xl" aria-hidden>☕</div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-2">
                        <DietMark diet={item.diet} />
                        <p className="font-semibold leading-tight">{item.name}</p>
                      </div>
                      {item.description && <p className="mt-0.5 line-clamp-2 text-xs text-mist/55">{item.description}</p>}
                      <MacroLine n={item.nutrition} />
                      <div className="mt-1 flex flex-wrap gap-1">
                        {isHighProtein(item) && (
                          <span className="rounded-full bg-lime/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-lime">High protein</span>
                        )}
                        {item.tags.map((t) => (
                          <span key={t} className="rounded-full bg-lilac/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-lilac">{t}</span>
                        ))}
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="font-display font-bold">{rupees(item.price)}</span>
                        {!item.inStock ? (
                          <span className="text-xs font-semibold text-coral">Sold out</span>
                        ) : cart[item.id] ? (
                          <div className="club-chosen flex items-center gap-3 rounded-full bg-lime px-1 text-night">
                            <button onClick={() => change(item.id, -1)} className="club-press size-8 text-lg font-bold" aria-label={`One less ${item.name}`}>−</button>
                            <span className="min-w-4 text-center font-bold tabular-nums">{cart[item.id]}</span>
                            <button onClick={() => change(item.id, 1)} className="club-press size-8 text-lg font-bold" aria-label={`One more ${item.name}`}>+</button>
                          </div>
                        ) : (
                          <button onClick={() => change(item.id, 1)} className="club-press rounded-full border border-lime px-4 py-1 text-sm font-semibold text-lime transition-colors hover:bg-lime hover:text-night">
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
                  <li key={item.id} className="club-rise flex items-center justify-between gap-2 py-2">
                    <span className="min-w-0 truncate">{qty} × {item.name}</span>
                    <span className="shrink-0 tabular-nums">{rupees(item.price * qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 border-t border-white/10 pt-3">
                <MacroTotals lines={lines} />
              </div>
              <div className="mt-3 flex justify-between border-t border-white/10 pt-3 font-display font-bold">
                <span>Total</span>
                <span>{rupees(total)}</span>
              </div>
              <button onClick={() => setCheckout(true)} className="club-press mt-4 w-full rounded-xl bg-lime py-3 font-semibold text-night transition hover:-translate-y-0.5">
                Review and order
              </button>
            </>
          )}
        </aside>
      </div>

      {/* Room at the bottom on phones so the cart bar never hides the last item */}
      {count > 0 && <div className="h-24 lg:hidden" aria-hidden />}

      {count > 0 && !checkout && (
        <button
          key={bump}
          onClick={() => setCheckout(true)}
          className="club-bump fixed inset-x-4 bottom-24 z-20 mx-auto flex max-w-xl items-center justify-between rounded-2xl bg-lime px-5 py-3.5 font-semibold text-night shadow-[0_10px_40px_rgb(216_246_90/0.35)] lg:hidden"
        >
          <span>{count} {count === 1 ? 'item' : 'items'} · {rupees(total)}</span>
          <span>View cart ›</span>
        </button>
      )}

      {checkout && m && (
        <Checkout
          lines={lines}
          total={total}
          menu={m}
          tableFromQr={tableFromQr}
          courtFromQr={courtFromQr}
          onChange={change}
          onClose={() => setCheckout(false)}
          onPlaced={(order) => {
            setCart({})
            setCheckout(false)
            setSent(order)
            tell({ kind: 'sent', number: order.number })
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
      )}
    </main>
  )
}

function Checkout({ lines, total, menu, tableFromQr, courtFromQr, onChange, onClose, onPlaced }: {
  lines: { item: MenuItem; qty: number }[]
  total: number
  menu: Menu
  tableFromQr: number | null
  courtFromQr: string | null
  onChange: (id: string, by: number) => void
  onClose: () => void
  onPlaced: (order: CafeOrder) => void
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
  // Scanned a court's code and has a game on that court: bring it there (once, until they pick otherwise).
  const qrGame = courtFromQr ? games.find((g) => g.courtId === courtFromQr) : undefined
  const [qrApplied, setQrApplied] = useState(false)
  useEffect(() => {
    if (qrGame && !qrApplied) {
      setWhere('COURT')
      setGameId(qrGame.id)
      setQrApplied(true)
    }
  }, [qrGame, qrApplied])
  const paise = useDinkValue() ?? 100
  const maxChips = Math.min(chips.data?.balance ?? 0, dinksFor(total, paise))
  const use = dinkUse(Math.min(useChips, maxChips), total, paise)
  const chipsUsed = use.dinks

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
    onSuccess: (order) => {
      queries.invalidateQueries({ queryKey: ['cafe-orders'] })
      queries.invalidateQueries({ queryKey: ['chips'] })
      onPlaced(order)
    },
    onError: () => queries.invalidateQueries({ queryKey: ['menu'] }),
  })

  const option = (on: boolean) =>
    `club-press flex-1 rounded-xl border py-2.5 text-sm font-semibold transition-colors ${on ? 'border-lime bg-lime text-night' : 'border-white/15 hover:border-white/35'}`

  const footer = (
    <>
      <div className="space-y-1 text-sm">
        <div className="flex justify-between text-mist/70"><span>Total</span><span className="tabular-nums">{rupees(total)}</span></div>
        {chipsUsed > 0 && <div className="flex justify-between text-mist/70"><span>{chipsUsed} Dinks</span><span className="tabular-nums">−{rupees(use.rupees)}</span></div>}
        <div className="flex justify-between font-display text-base font-bold">
          <span>{total - use.rupees === 0 ? 'Fully paid with Dinks' : 'Pay at the café'}</span>
          <span className="tabular-nums">{rupees(total - use.rupees)}</span>
        </div>
      </div>
      {!menu.openNow && !afterGame && <p className="mt-2 text-sm text-coral">The café is closed right now, so orders can&apos;t go through.</p>}
      {place.error && (
        <p role="alert" className="mt-2 text-sm text-coral">
          {place.error instanceof ApiError ? place.error.message : 'Could not place the order. Please try again.'}
        </p>
      )}
      <button
        disabled={place.isPending || lines.length === 0 || (where === 'COURT' && !game)}
        onClick={() => place.mutate()}
        className="club-press mt-3 w-full rounded-xl bg-lime py-3.5 font-semibold text-night transition hover:-translate-y-0.5 disabled:opacity-50"
      >
        {place.isPending ? 'Sending to the kitchen…' : lines.length === 0 ? 'Your cart is empty' : 'Place order'}
      </button>
    </>
  )

  return (
    <Sheet title="Your order" backLabel="Back to menu" onClose={onClose} footer={footer}>
      {lines.length === 0 && <p className="py-6 text-center text-mist/55">Your cart is empty. Head back to the menu to add something.</p>}
      <ul className="divide-y divide-white/5">
        {lines.map(({ item, qty }) => (
          <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <DietMark diet={item.diet} />
              <span className="truncate">{item.name}</span>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-white/15 px-1">
                <button onClick={() => onChange(item.id, -1)} className="club-press size-7" aria-label={`One less ${item.name}`}>−</button>
                <span className="min-w-4 text-center text-sm font-bold tabular-nums">{qty}</span>
                <button onClick={() => onChange(item.id, 1)} className="club-press size-7" aria-label={`One more ${item.name}`}>+</button>
              </div>
              <span className="w-16 text-right tabular-nums">{rupees(item.price * qty)}</span>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-4">
        <MacroTotals lines={lines} />
      </div>

      <h3 className="mt-6 text-sm font-semibold text-mist/70">Where should we bring it?</h3>
      <div className="mt-2 flex gap-2">
        <button onClick={() => setWhere('COURT')} disabled={games.length === 0} className={`${option(where === 'COURT')} disabled:opacity-35`}>🎾 My court</button>
        <button onClick={() => setWhere('TABLE')} className={option(where === 'TABLE')}>🪑 A table</button>
        <button onClick={() => setWhere('PICKUP')} className={option(where === 'PICKUP')}>🛍️ Pick up</button>
      </div>
      {courtFromQr && !qrGame && bookings.data && (
        <p className="mt-1.5 text-xs text-amber-200">This court&apos;s code brings orders to whoever has a game on it right now. You can pick yours up at the counter.</p>
      )}
      {games.length === 0 && !courtFromQr && <p className="mt-1.5 text-xs text-mist/45">Court delivery is for games you&apos;ve booked today.</p>}

      {where === 'TABLE' && (
        <div className="club-rise mt-4">
          <p className="text-sm text-mist/70">Which table are you at?</p>
          <div className="mt-2 grid grid-cols-6 gap-1.5" role="radiogroup" aria-label="Table number">
            {Array.from({ length: menu.tables }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                role="radio"
                aria-checked={table === n}
                onClick={() => setTable(n)}
                className={`club-press rounded-lg border py-2 text-sm font-bold tabular-nums transition-colors ${
                  table === n ? 'club-chosen border-lime bg-lime text-night' : 'border-white/12 text-mist/80 hover:border-white/35'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}

      {games.length > 0 && (
        <>
          {games.length > 1 && (where === 'COURT' || afterGame) && (
            <div className="mt-4">
              <p className="mb-2 text-sm text-mist/70">Which game?</p>
              <Select
                label="Which game"
                value={game?.id ?? ''}
                options={games.map((g) => ({ value: g.id, label: `${g.courtName}, ${timeOf(g.startsAt)} to ${timeOf(g.endsAt)}` }))}
                onChange={(v) => setGameId(v)}
              />
            </div>
          )}
          <h3 className="mt-6 text-sm font-semibold text-mist/70">When?</h3>
          <div className="mt-2 flex gap-2">
            <button onClick={() => setAfterGame(false)} className={option(!afterGame)}>Now</button>
            <button onClick={() => setAfterGame(true)} className={option(afterGame)}>
              When my game ends{game ? ` (${timeOf(game.endsAt)})` : ''}
            </button>
          </div>
        </>
      )}

      <label className="mt-6 block text-sm">
        <span className="font-semibold text-mist/70">Anything we should know?</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Less sugar, extra ice, no onions…" className="mt-2 w-full rounded-xl border border-white/15 bg-night px-3 py-2.5 outline-none transition-colors focus:border-lime" />
      </label>

      {maxChips > 0 && (
        <div className="mt-6 rounded-2xl border border-white/10 p-4">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold text-mist/70">Pay with Dinks</span>
            <span className="font-display font-bold text-lime tabular-nums">{chipsUsed} <span className="text-sm font-semibold text-mist/60">= {rupees(use.rupees)}</span></span>
          </div>
          <input type="range" min={0} max={maxChips} value={Math.min(useChips, maxChips)} onChange={(e) => setUseChips(Number(e.target.value))} className="mt-2 w-full accent-[#d8f65a]" aria-label="Dinks to use" />
          <div className="flex justify-between text-xs text-mist/45">
            <span>You have {chips.data?.balance} Dinks, each worth {dinkWorth(paise)}</span>
            <button type="button" onClick={() => setUseChips(maxChips)} className="font-semibold text-lime">Use {maxChips}</button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
