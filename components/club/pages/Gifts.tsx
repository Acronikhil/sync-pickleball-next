'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent } from 'react'
import { ApiError, api, post, type GiftCard, type GiftKind, type GiftOptions, type GiftRedeemed } from '@/lib/club/api'
import { useAuth } from '@/lib/club/auth'
import { Page, PageHeader } from '@/components/club/ui'
import { PayGiftOnline } from '@/components/club/PayOnline'
import { GiftCardArt, ShareGift, giftWhat } from '@/components/club/GiftCardArt'
import { dinksFor } from '@/lib/club/dinks'
import { rupees } from '@/lib/club/time'

const AMOUNTS = [500, 1000, 2000]

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })

const message = (e: unknown, fallback: string) => (e instanceof ApiError ? e.message : fallback)

/** "Got a gift code?" Filled in already when they came from a gift link and had to sign in first. */
function Claim() {
  const queries = useQueryClient()
  const [code, setCode] = useState('')
  const [done, setDone] = useState<GiftRedeemed | null>(null)
  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get('claim')
    if (fromLink) setCode(fromLink.toUpperCase())
  }, [])
  const claim = useMutation({
    mutationFn: () => post<GiftRedeemed>('/me/gifts/redeem', { code }),
    onSuccess: (r) => {
      setDone(r)
      setCode('')
      queries.invalidateQueries({ queryKey: ['chips'] })
      queries.invalidateQueries({ queryKey: ['packs'] })
    },
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    setDone(null)
    if (code.replace(/[^A-Za-z0-9]/g, '').length < 10) return
    claim.mutate()
  }

  return (
    <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <h2 className="font-display text-lg font-bold">Got a gift code?</h2>
      <form onSubmit={submit} noValidate className="mt-3 flex gap-2">
        <input className="club-field min-w-0 flex-1 font-mono uppercase tracking-widest" placeholder="ABCDE-23456" value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 14))} aria-label="Gift code" autoCapitalize="characters" />
        <button disabled={claim.isPending || code.replace(/[^A-Za-z0-9]/g, '').length < 10}
          className="club-press rounded-xl bg-lime px-5 font-semibold text-night disabled:opacity-50">
          {claim.isPending ? 'Claiming…' : 'Claim'}
        </button>
      </form>
      {claim.error && <p className="mt-3 text-sm text-coral" role="alert">{message(claim.error, 'That didn’t work. Please try again.')}</p>}
      {done && (
        <p className="mt-3 text-sm text-lime" role="status">
          {giftWhat(done)} from {done.fromName} {done.kind === 'DINKS' ? 'are in your Dinks now.' : 'are ready. Pick "Use my pack" when you book.'}
        </p>
      )}
    </section>
  )
}

/** One gift the member bought: pay for it, send it, or see who claimed it. */
function Sent({ g }: { g: GiftCard }) {
  const queries = useQueryClient()
  const drop = useMutation({
    mutationFn: () => post(`/me/gifts/${g.id}/cancel`),
    onSuccess: () => queries.invalidateQueries({ queryKey: ['gifts'] }),
  })
  return (
    <li className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold text-cream">{giftWhat(g)}{g.toName ? ` for ${g.toName}` : ''}</p>
        <p className="text-sm tabular-nums text-mist/60">{rupees(g.price)}</p>
      </div>
      {g.status === 'PENDING' && (
        <>
          <p className="mt-1 text-sm text-mist/65">Waiting for payment. You get the code to send as soon as it&apos;s paid.</p>
          <PayGiftOnline gift={g} />
          <button type="button" onClick={() => drop.mutate()} disabled={drop.isPending} className="mt-2 text-xs text-mist/50 underline underline-offset-4">
            Don&apos;t want it any more
          </button>
        </>
      )}
      {g.status === 'ACTIVE' && g.code && (
        <>
          <p className="mt-1 text-sm text-mist/65">
            Not claimed yet{g.expiresAt ? `. It lasts until ${day(g.expiresAt)}` : ''}.
          </p>
          <ShareGift g={{ ...g, code: g.code }} />
        </>
      )}
      {g.status === 'REDEEMED' && (
        <p className="mt-1 text-sm text-lime">
          Claimed{g.redeemedByName ? ` by ${g.redeemedByName}` : ''}{g.redeemedAt ? ` on ${day(g.redeemedAt)}` : ''}.
        </p>
      )}
    </li>
  )
}

/**
 * Gift cards: give Dinks or a game pack to a friend, paid online, then sent on
 * WhatsApp. Also where a member types in a code they were given.
 */
export function Gifts() {
  const { me } = useAuth()
  const queries = useQueryClient()
  const options = useQuery({ queryKey: ['gift-options'], queryFn: () => api<GiftOptions>('/public/gifts/options') })
  const online = useQuery({ queryKey: ['payment-options'], queryFn: () => api<{ online: boolean }>('/me/payments/options'), staleTime: 300_000 })
  const sent = useQuery({ queryKey: ['gifts'], queryFn: () => api<GiftCard[]>('/me/gifts') })

  const [kind, setKind] = useState<GiftKind>('DINKS')
  const [amount, setAmount] = useState(1000)
  const [custom, setCustom] = useState('')
  const [packTypeId, setPackTypeId] = useState('')
  const [toName, setToName] = useState('')
  const [fromName, setFromName] = useState(me?.name?.split(' ')[0] ?? '')
  const [note, setNote] = useState('')
  const [made, setMade] = useState<GiftCard | null>(null)
  const [error, setError] = useState<string | null>(null)

  const o = options.data
  const rupeesChosen = custom ? Number(custom) : amount
  const pack = o?.packs.find((p) => p.id === packTypeId)
  const preview = kind === 'DINKS'
    ? { kind, dinks: o ? dinksFor(rupeesChosen || 0, o.paisePerDink) : rupeesChosen, packName: null, packGames: null }
    : { kind, dinks: null, packName: pack?.name ?? null, packGames: pack?.games ?? null }

  const start = useMutation({
    mutationFn: () => post<GiftCard>('/me/gifts', {
      kind, rupees: kind === 'DINKS' ? rupeesChosen : null, packTypeId: kind === 'PACK' ? packTypeId : null,
      fromName, toName, message: note,
    }),
    onSuccess: (g) => {
      setMade(g)
      queries.invalidateQueries({ queryKey: ['gifts'] })
    },
    onError: (e) => setError(message(e, 'Could not start the gift. Please try again.')),
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (kind === 'DINKS' && o && !(rupeesChosen >= o.minRupees && rupeesChosen <= o.maxRupees)) {
      return setError(`Pick an amount from ${rupees(o.minRupees)} to ${rupees(o.maxRupees)}.`)
    }
    if (kind === 'PACK' && !pack) return setError('Pick a pack.')
    if (!fromName.trim()) return setError('Add your name so they know who it’s from.')
    start.mutate()
  }

  // Once the new gift is paid, it shows in the list with its code.
  const current = made ? sent.data?.find((g) => g.id === made.id) ?? made : null

  return (
    <Page>
      <PageHeader title="Gift cards" note="Give Dinks or a game pack to someone who'd love a game. Send it on WhatsApp in a tap." />

      <Claim />

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-lg font-bold">Give a gift</h2>
          {current && current.status !== 'CANCELLED' ? (
            <div className="mt-3 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              {current.status === 'PENDING' ? (
                <>
                  <p className="text-mist/75">Pay for the gift and you&apos;ll get the code to send.</p>
                  {online.data?.online
                    ? <PayGiftOnline gift={current} />
                    : <p className="mt-2 text-sm text-mist/60">Paying online isn&apos;t on yet. You can buy a gift card at the front desk.</p>}
                </>
              ) : current.code ? (
                <>
                  <p className="font-semibold text-lime">Paid. Here&apos;s your gift to send.</p>
                  <ShareGift g={{ ...current, code: current.code }} />
                </>
              ) : null}
              <button type="button" onClick={() => setMade(null)} className="mt-4 text-sm text-mist/55 underline underline-offset-4">
                Give another gift
              </button>
            </div>
          ) : online.data && !online.data.online ? (
            <div className="mt-3 rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-mist/75">
              <p>Gift cards are sold at the front desk for now. Paying online here is coming soon.</p>
              <p className="mt-2 text-sm text-mist/55">Pay by cash, UPI or card and you&apos;ll get a code to send straight away.</p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-3 space-y-4 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="What to give">
                {(['DINKS', 'PACK'] as const).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
                    disabled={k === 'PACK' && !o?.packs.length}
                    className={`club-press rounded-xl border py-2.5 text-sm font-semibold disabled:opacity-40 ${kind === k ? 'border-lime bg-lime/10 text-lime' : 'border-white/15 text-mist/80'}`}>
                    {k === 'DINKS' ? 'Dinks' : 'A game pack'}
                  </button>
                ))}
              </div>

              {kind === 'DINKS' ? (
                <div>
                  <p className="text-sm font-semibold text-mist/70">How much?</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {AMOUNTS.map((a) => (
                      <button key={a} type="button" onClick={() => { setAmount(a); setCustom('') }}
                        className={`club-press rounded-full border px-4 py-2 text-sm font-semibold ${!custom && amount === a ? 'border-lime bg-lime/10 text-lime' : 'border-white/15 text-mist/80'}`}>
                        {rupees(a)}
                      </button>
                    ))}
                    <input className="club-field w-32" inputMode="numeric" placeholder="Other ₹" value={custom} aria-label="Another amount in rupees"
                      onChange={(e) => setCustom(e.target.value.replace(/\D/g, '').slice(0, 5))} />
                  </div>
                  <p className="mt-2 text-xs text-mist/55">Dinks pay for up to half of a court booking, and for café orders in full.</p>
                </div>
              ) : (
                <label className="block text-sm font-semibold text-mist/70">Which pack?
                  <select className="club-field club-select mt-2 w-full" value={packTypeId} onChange={(e) => setPackTypeId(e.target.value)}>
                    <option value="">Pick a pack</option>
                    {o?.packs.map((p) => <option key={p.id} value={p.id}>{p.name}: {p.games} games, {rupees(p.price)}</option>)}
                  </select>
                  {pack && <span className="mt-2 block text-xs font-normal text-mist/55">Their {pack.validDays} days start when they claim it.</span>}
                </label>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-mist/70">For
                  <input className="club-field mt-2 w-full" placeholder="Their name" value={toName} maxLength={60} onChange={(e) => setToName(e.target.value)} />
                </label>
                <label className="block text-sm font-semibold text-mist/70">From
                  <input className="club-field mt-2 w-full" placeholder="Your name" value={fromName} maxLength={60} onChange={(e) => setFromName(e.target.value)} />
                </label>
              </div>
              <label className="block text-sm font-semibold text-mist/70">A note (if you like)
                <textarea className="club-field mt-2 w-full" rows={2} maxLength={300} placeholder="Happy birthday! See you on court."
                  value={note} onChange={(e) => setNote(e.target.value)} />
              </label>

              {error && <p className="text-sm text-coral" role="alert">{error}</p>}
              <button disabled={start.isPending} className="club-press w-full rounded-full bg-lime py-3 font-semibold text-night disabled:opacity-50">
                {start.isPending ? 'One moment…' : `Continue, ${rupees(kind === 'DINKS' ? rupeesChosen || 0 : pack?.price ?? 0)}`}
              </button>
            </form>
          )}
        </div>

        <div className={`lg:pt-10 ${online.data && !online.data.online && !current ? 'hidden' : ''}`}>
          <GiftCardArt g={{ ...preview, fromName: fromName || 'You', toName: toName || null, message: note || null }} />
          <p className="mt-3 text-center text-xs text-mist/50">How your gift will look. It lasts a year.</p>
        </div>
      </section>

      {(sent.data?.length ?? 0) > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-bold">Gifts you&apos;ve given</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {sent.data!.map((g) => <Sent key={g.id} g={g} />)}
          </ul>
        </section>
      )}
      <div className="h-16" />
    </Page>
  )
}
