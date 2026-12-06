'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ApiError, api, post, type Booking } from '@/lib/club/api'
import { PageHeader } from '@/components/club/ui'
import { Select } from '@/components/club/Select'
import { StatusBadge } from '@/components/club/StatusBadge'
import { PayOnline } from '@/components/club/PayOnline'
import { addDays, dayOf, rupees, timeOf, todayIso } from '@/lib/club/time'

const SOURCE: Record<Booking['source'], string> = {
  SITE: 'Sync',
  DISTRICT: 'District',
  HUDLE: 'Hudle',
  WALKIN: 'At the desk',
}

/** Upcoming and past games from every channel, plus claiming a District or Hudle booking. */
export function MyBookings() {
  const queries = useQueryClient()
  const list = useQuery({ queryKey: ['bookings'], queryFn: () => api<Booking[]>('/me/bookings') })
  const [claiming, setClaiming] = useState(false)

  const cancel = useMutation({
    mutationFn: (id: string) => post<Booking>(`/me/bookings/${id}/cancel`),
    onSuccess: () => {
      queries.invalidateQueries({ queryKey: ['bookings'] })
      queries.invalidateQueries({ queryKey: ['chips'] })
      queries.invalidateQueries({ queryKey: ['availability'] })
    },
  })

  const now = Date.now()
  const all = list.data ?? []
  const upcoming = all
    .filter((b) => new Date(b.endsAt).getTime() > now && (b.status === 'CONFIRMED' || b.status === 'CLAIMED'))
    .reverse()
  const past = all.filter((b) => !upcoming.includes(b))

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <PageHeader title="My games" note="Everything you've booked, from our app, District, Hudle or the desk.">
        <Link href="/club/book" className="rounded-full bg-lime px-4 py-2 text-sm font-semibold text-night">
          Book a court
        </Link>
      </PageHeader>

      <div className="lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
      <aside className="lg:sticky lg:top-8 lg:order-2">
      <section className="mt-6 rounded-3xl lg:mt-0 border border-white/10 bg-gradient-to-br from-plum to-ink p-5">
        <p className="font-display font-bold">Booked on District or Hudle?</p>
        <p className="mt-1 text-sm text-mist/70">
          Add it here and earn Dinks for it too. We check it at the desk, usually the same day.
        </p>
        {claiming ? (
          <ClaimForm onDone={() => setClaiming(false)} />
        ) : (
          <button onClick={() => setClaiming(true)} className="mt-4 rounded-xl border border-lime/60 px-4 py-2 text-sm font-semibold text-lime">
            Add a booking
          </button>
        )}
      </section>
      </aside>
      <div className="min-w-0 lg:order-1">


      {cancel.error && (
        <p role="alert" className="mt-4 text-sm text-coral">
          {cancel.error instanceof ApiError ? cancel.error.message : 'Could not cancel. Please try again.'}
        </p>
      )}

      <h2 className="mt-8 font-display text-lg font-bold lg:mt-0">Coming up</h2>
      {list.isLoading && <p className="mt-3 text-mist/50">Loading…</p>}
      {list.data && upcoming.length === 0 && (
        <p className="mt-3 text-mist/60">
          Nothing booked yet. <Link href="/club/book" className="text-lime underline">Find a court</Link>
        </p>
      )}
      <ul className="mt-3 grid gap-3 xl:grid-cols-2">
        {upcoming.map((b) => (
          <li key={b.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display font-bold">
                  {dayOf(b.startsAt)} · {timeOf(b.startsAt)}
                </p>
                <p className="mt-0.5 text-sm text-mist/65">
                  {b.courtName ?? SOURCE[b.source]} · until {timeOf(b.endsAt)}
                  {b.externalRef && ` · ${b.externalRef}`}
                </p>
              </div>
              <StatusBadge status={b.status} />
            </div>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-mist/70">
                {b.payMode === 'AT_CLUB'
                  ? `Pay ${rupees(b.toPay)} at the club`
                  : b.payMode === 'ONLINE'
                    ? 'Paid online'
                    : b.payMode === 'PACK'
                      ? 'Paid with your pack'
                      : `Paid on ${SOURCE[b.source]}`}
                {b.chipsUsed > 0 && ` (${b.chipsUsed} Dinks used)`}
              </span>
              <span className="text-lime">+{b.chipsToEarn} Dinks</span>
            </div>
            <PayOnline booking={b} />
            {b.payMode === 'ONLINE' && b.status === 'CONFIRMED' && (
              <p className="mt-3 text-xs text-mist/50">Need to cancel? Ask the desk, they'll refund you.</p>
            )}
            {b.canCancel && (
              <button
                onClick={() => {
                  if (confirm('Cancel this booking? Any Dinks you used come back to you.')) cancel.mutate(b.id)
                }}
                disabled={cancel.isPending}
                className="mt-3 text-sm text-mist/55 underline"
              >
                Cancel booking
              </button>
            )}
          </li>
        ))}
      </ul>

      {past.length > 0 && (
        <>
          <h2 className="mt-10 font-display text-lg font-bold">Earlier</h2>
          <ul className="mt-3 divide-y divide-white/5">
            {past.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">
                    {dayOf(b.startsAt)} · {timeOf(b.startsAt)}
                  </p>
                  <p className="text-xs text-mist/50">
                    {b.courtName ?? SOURCE[b.source]}
                    {b.note && ` · ${b.note}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {b.status === 'PLAYED' && <span className="text-sm font-semibold text-lime">+{b.chipsToEarn}</span>}
                  <StatusBadge status={b.status} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      </div>
      </div>
    </main>
  )
}

function ClaimForm({ onDone }: { onDone: () => void }) {
  const queries = useQueryClient()
  const [source, setSource] = useState<'DISTRICT' | 'HUDLE'>('DISTRICT')
  const [reference, setReference] = useState('')
  const [date, setDate] = useState(todayIso)
  const [start, setStart] = useState('18:00')
  const [hours, setHours] = useState(1)
  const [amount, setAmount] = useState('')

  const claim = useMutation({
    mutationFn: () =>
      post<Booking>('/me/bookings/claim', { source, reference, date, start, hours, amount: Number(amount || 0) }),
    onSuccess: () => {
      queries.invalidateQueries({ queryKey: ['bookings'] })
      onDone()
    },
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    claim.mutate()
  }

  const field = 'mt-1.5 w-full rounded-xl border border-white/15 bg-night/60 px-3 py-2.5 outline-none focus:border-lime'
  return (
    <form onSubmit={submit} className="mt-4 space-y-3 text-sm">
      <div className="flex gap-2">
        {(['DISTRICT', 'HUDLE'] as const).map((s) => (
          <button
            type="button"
            key={s}
            onClick={() => setSource(s)}
            aria-pressed={source === s}
            className={`flex-1 rounded-xl border py-2 font-semibold ${source === s ? 'border-lime bg-lime text-night' : 'border-white/15'}`}
          >
            {SOURCE[s]}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="text-mist/70">Booking ID from the {SOURCE[source]} app</span>
        <input className={field} value={reference} onChange={(e) => setReference(e.target.value)} required minLength={4} maxLength={64} placeholder="e.g. DST48213" />
      </label>
      <div className="grid grid-cols-3 gap-2">
        <label className="col-span-1 block">
          <span className="text-mist/70">Date</span>
          <input type="date" className={field} value={date} min={addDays(todayIso(), -30)} max={addDays(todayIso(), 60)} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label className="block">
          <span className="text-mist/70">Start</span>
          <input type="time" step={1800} className={field} value={start} onChange={(e) => setStart(e.target.value)} required />
        </label>
        <div>
          <span className="text-mist/70">Hours</span>
          <Select className="mt-1.5" label="Hours" value={hours} options={[1, 2, 3].map((h) => ({ value: h, label: `${h} hr` }))} onChange={setHours} />
        </div>
      </div>
      <label className="block">
        <span className="text-mist/70">Amount you paid (₹)</span>
        <input inputMode="numeric" className={field} value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} required placeholder="800" />
      </label>
      {claim.error && (
        <p role="alert" className="text-coral">
          {claim.error instanceof ApiError ? claim.error.message : 'Could not add it. Please try again.'}
          {claim.error instanceof ApiError && claim.error.code === 'phone_needed' && (
            <>
              {' '}
              <Link href="/club/profile" className="font-semibold text-lime underline">Add my details</Link>
            </>
          )}
        </p>
      )}
      <div className="flex gap-2">
        <button disabled={claim.isPending} className="flex-1 rounded-xl bg-lime py-2.5 font-semibold text-night disabled:opacity-50">
          {claim.isPending ? 'Sending…' : 'Send for checking'}
        </button>
        <button type="button" onClick={onDone} className="px-4 text-mist/60">
          Not now
        </button>
      </div>
    </form>
  )
}
