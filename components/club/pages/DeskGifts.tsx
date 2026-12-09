'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError, api, post, type GiftCard, type GiftKind, type GiftOptions } from '@/lib/club/api'
import { GiftCardArt, ShareGift, giftWhat, showCode } from '@/components/club/GiftCardArt'
import { rupees } from '@/lib/club/time'

const AMOUNTS = [500, 1000, 2000]
const METHODS = [['CASH', 'Cash'], ['UPI', 'UPI'], ['CARD', 'Card']] as const

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })

/**
 * Gift cards at the front desk: Dinks or a pack, paid in cash, UPI or card.
 * The code is ready at once, to send on WhatsApp or write on a card. Below,
 * the latest gifts sold and whether they've been claimed.
 */
export function DeskGifts() {
  const queries = useQueryClient()
  const options = useQuery({ queryKey: ['gift-options'], queryFn: () => api<GiftOptions>('/public/gifts/options') })
  const sold = useQuery({ queryKey: ['gift-sales'], queryFn: () => api<GiftCard[]>('/staff/gifts') })
  const [kind, setKind] = useState<GiftKind>('DINKS')
  const [amount, setAmount] = useState('1000')
  const [packTypeId, setPackTypeId] = useState('')
  const [fromName, setFromName] = useState('')
  const [toName, setToName] = useState('')
  const [note, setNote] = useState('')
  const [made, setMade] = useState<GiftCard | null>(null)
  const [error, setError] = useState<string | null>(null)

  const o = options.data
  const pack = o?.packs.find((p) => p.id === packTypeId)
  const price = kind === 'DINKS' ? Number(amount) || 0 : pack?.price ?? 0

  const sell = useMutation({
    mutationFn: (method: string) => post<GiftCard>('/staff/gifts', {
      kind, rupees: kind === 'DINKS' ? price : null, packTypeId: kind === 'PACK' ? packTypeId : null,
      fromName, toName, message: note, method,
    }),
    onSuccess: (g) => {
      setMade(g)
      setFromName('')
      setToName('')
      setNote('')
      queries.invalidateQueries({ queryKey: ['gift-sales'] })
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not sell the gift card.'),
  })

  function pay(method: string, label: string) {
    setError(null)
    if (kind === 'PACK' && !pack) return setError('Pick a pack.')
    if (!fromName.trim()) return setError('Who is it from? The friend sees this name.')
    if (window.confirm(`Sell a ${rupees(price)} gift card, paid by ${label}?`)) sell.mutate(method)
  }

  return (
    <main className="mx-auto max-w-5xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Gift cards</h1>
      <p className="mt-1 text-sm text-mist/55">Sell Dinks or a game pack as a gift. The code is ready straight away.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {made && made.code ? (
          <section className="rounded-3xl border border-lime/30 bg-lime/[0.05] p-5">
            <p className="font-semibold text-lime">Sold. Give them this code:</p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-[0.2em] text-cream">{showCode(made.code)}</p>
            <p className="mt-2 text-sm text-mist/65">Their friend claims it in Sync Club under Gift cards, or from the link.</p>
            <ShareGift g={{ ...made, code: made.code }} />
            <button type="button" onClick={() => setMade(null)} className="mt-4 text-sm text-mist/55 underline underline-offset-4">Sell another</button>
          </section>
        ) : (
          <section className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <div className="grid grid-cols-2 gap-2">
              {(['DINKS', 'PACK'] as const).map((k) => (
                <button key={k} type="button" onClick={() => setKind(k)} disabled={k === 'PACK' && !o?.packs.length}
                  className={`club-press rounded-xl border py-2.5 text-sm font-semibold disabled:opacity-40 ${kind === k ? 'border-lime bg-lime/10 text-lime' : 'border-white/15 text-mist/80'}`}>
                  {k === 'DINKS' ? 'Dinks' : 'A game pack'}
                </button>
              ))}
            </div>
            {kind === 'DINKS' ? (
              <div className="flex flex-wrap gap-2">
                {AMOUNTS.map((a) => (
                  <button key={a} type="button" onClick={() => setAmount(String(a))}
                    className={`club-press rounded-full border px-4 py-2 text-sm font-semibold ${amount === String(a) ? 'border-lime bg-lime/10 text-lime' : 'border-white/15 text-mist/80'}`}>
                    {rupees(a)}
                  </button>
                ))}
                <input className="club-field w-32" inputMode="numeric" placeholder="Other ₹" aria-label="Amount in rupees"
                  value={AMOUNTS.map(String).includes(amount) ? '' : amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 5))} />
              </div>
            ) : (
              <select className="club-field club-select w-full" value={packTypeId} onChange={(e) => setPackTypeId(e.target.value)} aria-label="Pack">
                <option value="">Pick a pack</option>
                {o?.packs.map((p) => <option key={p.id} value={p.id}>{p.name}: {p.games} games, {rupees(p.price)}</option>)}
              </select>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="club-field" placeholder="From (buyer's name)" value={fromName} maxLength={60} onChange={(e) => setFromName(e.target.value)} aria-label="From" />
              <input className="club-field" placeholder="For (if they say)" value={toName} maxLength={60} onChange={(e) => setToName(e.target.value)} aria-label="For" />
            </div>
            <textarea className="club-field w-full" rows={2} maxLength={300} placeholder="A note (if they want one)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
            <div>
              <p className="text-sm text-mist/65">Collect {rupees(price)}, then tap how they paid:</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {METHODS.map(([m, label]) => (
                  <button key={m} type="button" disabled={sell.isPending || price <= 0} onClick={() => pay(m, label)}
                    className="club-press rounded-xl border border-white/15 py-2.5 text-sm font-semibold hover:border-lime disabled:opacity-50">
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {error && <p className="text-sm text-coral" role="alert">{error}</p>}
          </section>
        )}
        <div className="hidden lg:block">
          <GiftCardArt
            g={kind === 'DINKS'
              ? { kind, dinks: o ? Math.ceil((price * 100) / o.paisePerDink) : price, packName: null, packGames: null, fromName: fromName || 'Their name', toName: toName || null, message: note || null }
              : { kind, dinks: null, packName: pack?.name ?? null, packGames: pack?.games ?? null, fromName: fromName || 'Their name', toName: toName || null, message: note || null }}
            code={made?.code} />
        </div>
      </div>

      <section className="mt-10">
        <h2 className="font-display text-lg font-bold">Recent gift cards</h2>
        {sold.data?.length === 0 && <p className="mt-2 text-sm text-mist/55">None sold yet.</p>}
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-mist/55">
              <tr><th className="py-2 font-semibold">Code</th><th className="font-semibold">Gift</th><th className="font-semibold">From</th><th className="font-semibold">Paid</th><th className="font-semibold">Claimed</th></tr>
            </thead>
            <tbody>
              {sold.data?.map((g) => (
                <tr key={g.id} className="border-t border-white/10">
                  <td className="py-2 font-mono">{g.code ? showCode(g.code) : ''}</td>
                  <td>{giftWhat(g)}</td>
                  <td>{g.fromName}</td>
                  <td className="tabular-nums">{rupees(g.price)} {g.paidVia === 'UPI' ? 'UPI' : g.paidVia?.toLowerCase()}{g.paidAt ? `, ${day(g.paidAt)}` : ''}</td>
                  <td>{g.status === 'REDEEMED' ? `${g.redeemedByName ?? 'Yes'}${g.redeemedAt ? `, ${day(g.redeemedAt)}` : ''}` : <span className="text-mist/50">Not yet</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="h-16" />
    </main>
  )
}
