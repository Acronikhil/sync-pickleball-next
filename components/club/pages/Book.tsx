'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ApiError, api, post, type Availability, type Booking, type Chips, type Slot, type MyPacks, type WaitEntry } from '@/lib/club/api'
import { BookingOptions } from '@/components/club/BookingOptions'
import { ClosureNotes, clubClosedAt } from '@/components/club/ClosureNotes'
import { BallLoader, Celebrate } from '@/components/club/motion'
import { PageHeader } from '@/components/club/ui'
import { booking } from '@/lib/dinky/booking'
import { addDays, clock, dayOf, rupees, timeOf, todayIso } from '@/lib/club/time'
import { dinkUse, dinkWorth, dinksFor, useDinkValue } from '@/lib/club/dinks'

const DAYS_AHEAD = 14

/** Free courts for `count` back to back slots starting at slots[index], or [] if they don't run on. */
function freeFor(slots: Slot[], index: number, count: number): string[] {
  let free = slots[index]?.freeCourts ?? []
  for (let k = 1; k < count; k++) {
    const prev = slots[index + k - 1]
    const next = slots[index + k]
    if (!next || next.start !== prev.end) return []
    free = free.filter((id) => next.freeCourts.includes(id))
  }
  return free
}

/** Pick a day, a time and how long. We assign a free court. Pay at the club, part with Dinks if you like. */
export function Book() {
  const queries = useQueryClient()
  const [date, setDate] = useState(todayIso)
  const [startIndex, setStartIndex] = useState<number | null>(null)
  const [length, setLength] = useState(1)
  const [chipsToUse, setChipsToUse] = useState(0)
  const [done, setDone] = useState<Booking | null>(null)

  const day = useQuery({
    queryKey: ['availability', date],
    queryFn: () => api<Availability>(`/public/availability?date=${date}`),
  })
  const chips = useQuery({ queryKey: ['chips'], queryFn: () => api<Chips>('/me/chips') })

  const slots = useMemo(() => day.data?.slots ?? [], [day.data])
  const lengths = useMemo(() => {
    if (startIndex === null || !day.data) return []
    return Array.from({ length: day.data.maxSlots }, (_, i) => i + 1).filter((n) => freeFor(slots, startIndex, n).length > 0)
  }, [startIndex, slots, day.data])
  const courtsFree = startIndex === null ? [] : freeFor(slots, startIndex, length)
  const price = startIndex === null ? 0 : slots.slice(startIndex, startIndex + length).reduce((sum, s) => sum + s.price, 0)
  // Dinks can cover up to maxChipShare of the price, at what a Dink is worth today.
  const paise = useDinkValue() ?? 100
  const capRupees = Math.floor((price * (day.data?.maxChipShare ?? 0)) / 100)
  const maxChips = Math.min(chips.data?.balance ?? 0, dinksFor(capRupees, paise))
  // A prepaid pack: one game per hour started, from one pack. No Dinks with it.
  const myPacks = useQuery({ queryKey: ['packs'], queryFn: () => api<MyPacks>('/me/packs') })
  const [usePack, setUsePack] = useState(false)
  const gamesNeeded = Math.ceil(((day.data?.slotMinutes ?? 60) * length) / 60)
  const packGames = Math.max(0, ...(myPacks.data?.packs.filter((p) => p.usable).map((p) => p.gamesLeft) ?? [0]))
  const packCovers = startIndex !== null && packGames >= gamesNeeded
  const payingWithPack = usePack && packCovers
  const use = payingWithPack ? { dinks: 0, rupees: 0 } : dinkUse(Math.min(chipsToUse, maxChips), capRupees, paise)
  const usingChips = use.dinks

  // Tell Dinky about the booking: opening this screen gets him excited, and if a
  // started booking is left here without being confirmed, that's an abandonment.
  useEffect(() => {
    booking.entered()
    return () => booking.left()
  }, [])

  const book = useMutation({
    mutationFn: () =>
      post<Booking>('/me/bookings', {
        // No court: the server gives the first one free for the whole time.
        date,
        start: slots[startIndex!].start,
        slots: length,
        chips: usingChips,
        pack: payingWithPack,
      }),
    onSuccess: (b) => {
      // The API confirmed it: a real booking, so Dinky celebrates.
      booking.confirmed()
      setDone(b)
      queries.invalidateQueries({ queryKey: ['chips'] })
      queries.invalidateQueries({ queryKey: ['bookings'] })
      queries.invalidateQueries({ queryKey: ['availability'] })
      queries.invalidateQueries({ queryKey: ['packs'] })
    },
    onError: () => queries.invalidateQueries({ queryKey: ['availability', date] }),
  })

  function pickDate(d: string) {
    setDate(d)
    setStartIndex(null)
    book.reset()
  }

  // The waitlist: a full time can be waited for, and we say so on the slot.
  const waitlist = useQuery({ queryKey: ['waitlist'], queryFn: () => api<WaitEntry[]>('/me/waitlist') })
  const [waitNote, setWaitNote] = useState<string | null>(null)
  const slotInstant = (start: string) => new Date(`${date}T${start.slice(0, 5)}:00+05:30`).getTime()
  const isWaiting = (start: string) => (waitlist.data ?? []).some((w) => !w.eventId && new Date(w.startsAt).getTime() === slotInstant(start))
  const isPast = (start: string) => slotInstant(start) <= Date.now()
  const join = useMutation({
    mutationFn: (start: string) => post<WaitEntry>('/me/waitlist', { date, start }),
    onSuccess: (w) => {
      setWaitNote(`You're on the waitlist for ${w.what}. We'll tell you the moment a court frees up.`)
      queries.invalidateQueries({ queryKey: ['waitlist'] })
    },
    onError: (e) => {
      setWaitNote(e instanceof ApiError ? e.message : 'Could not join the waitlist. Please try again.')
      queries.invalidateQueries({ queryKey: ['availability', date] })
    },
  })

  function pickSlot(i: number) {
    // Picking a time is real booking intent (just looking at the page isn't).
    booking.started()
    setStartIndex(i)
    setLength(1)
    book.reset()
  }

  if (done) {
    return (
      <main className="club-rise mx-auto max-w-md px-5 pt-10 text-center">
        <Celebrate />
        <h1 className="mt-2 font-display text-2xl font-extrabold">You're booked!</h1>
        <p className="mt-3 text-mist/75">
          <span className="block font-display text-xl font-bold text-lime">{done.courtName} is yours</span>
          {dayOf(done.startsAt)} at {timeOf(done.startsAt)}.
        </p>
        <div className="mx-auto mt-6 max-w-xs rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left text-sm">
          <Row label="Price" value={rupees(done.amount)} />
          {done.chipsUsed > 0 && <Row label={`${done.chipsUsed} Dinks`} value={`−${rupees(done.chipsValue)}`} />}
          {done.payMode === 'PACK' && <Row label="From your pack" value={`−${rupees(done.amount)}`} />}
          <Row label="Pay at the club" value={rupees(done.toPay)} strong />
        </div>
        <p className="mt-5 text-sm text-lime">You'll earn {done.chipsToEarn} Dinks once you've played.</p>
        <Link href={`/club/open-games?booking=${done.id}`} className="mx-auto mt-4 block max-w-xs rounded-2xl border border-lilac/30 bg-lilac/10 px-4 py-3 text-sm font-semibold text-lilac">
          Need players? Post it as an open game →
        </Link>
        <div className="mt-8 flex flex-col gap-3">
          <Link href="/club/games" className="club-press rounded-xl bg-lime py-3.5 font-semibold text-night">See my games</Link>
          <Link href="/club/cafe" className="club-press rounded-xl border border-white/15 py-3 font-semibold">Pre-order from the café ☕</Link>
          <button onClick={() => { setDone(null); setStartIndex(null) }} className="py-2 text-sm text-mist/60">
            Book another
          </button>
        </div>
      </main>
    )
  }

  const dates = Array.from({ length: DAYS_AHEAD + 1 }, (_, i) => addDays(todayIso(), i))

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="club-rise">
        <PageHeader title="Book a court" note="Pick a day and a time. Pay at the club, and Dinks can cover up to half." />
      </div>

      <div className="lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
      <div>

      {/* Days */}
      <div className="-mx-5 mt-6 flex snap-x gap-2 overflow-x-auto px-5 pb-2 lg:mx-0 lg:mt-0 lg:flex-wrap lg:overflow-visible lg:px-0" role="listbox" aria-label="Day">
        {dates.map((d, i) => {
          const [weekday, num] = dayOf(d).split(' ')
          const active = d === date
          return (
            <button
              key={d}
              role="option"
              aria-selected={active}
              onClick={() => pickDate(d)}
              className={`club-press flex w-16 shrink-0 snap-start flex-col items-center rounded-2xl border py-2.5 transition ${
                active ? 'border-lime bg-lime text-night' : 'border-white/10 bg-white/[0.03] text-mist/80 hover:border-white/30'
              }`}
            >
              <span className="text-[11px] font-semibold uppercase">{i === 0 ? 'Today' : weekday.replace(',', '')}</span>
              <span className="font-display text-xl font-bold">{num}</span>
            </button>
          )
        })}
      </div>

      {/* Times */}
      <h2 className="mt-6 text-sm font-semibold text-mist/70">Start time</h2>
      {waitNote && (
        <p className="club-rise mt-2 rounded-xl bg-lilac/10 px-3 py-2 text-sm text-lilac" role="status">
          {waitNote} <button type="button" onClick={() => setWaitNote(null)} className="ml-1 text-xs text-mist/50 underline">OK</button>
        </p>
      )}
      <ClosureNotes closures={day.data?.closures} className="mt-2" />
      {day.isLoading && <BallLoader label="Finding free courts" />}
      {day.data && slots.length === 0 && <p className="mt-3 text-mist/60">The club is closed on this day.</p>}
      <div key={date} className="club-stagger mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
        {slots.map((s, i) => {
          const full = s.freeCourts.length === 0
          const active = i === startIndex
          // Closed for the whole club: nothing to wait for.
          const shut = full && !!clubClosedAt(day.data?.closures, date, s.start, day.data?.slotMinutes ?? 60)
          // A full time later on can be waited for; one that's gone can't.
          const canWait = full && !shut && !isPast(s.start)
          const waiting = canWait && isWaiting(s.start)
          return (
            <button
              key={s.start}
              disabled={full && !canWait}
              onClick={() => {
                if (!full) return pickSlot(i)
                if (waiting) return setWaitNote(`You're already on the waitlist for ${clock(s.start)}.`)
                if (window.confirm(`${clock(s.start)} is full. Join the waitlist? We'll tell you the moment a court frees up.`)) join.mutate(s.start)
              }}
              aria-pressed={active}
              title={canWait ? (waiting ? 'You are on the waitlist' : 'Full. Tap to join the waitlist') : undefined}
              className={`club-press rounded-xl border px-2 py-2.5 text-center transition ${
                active
                  ? 'club-chosen border-lime bg-lime/15 text-lime'
                  : waiting
                    ? 'border-lilac/40 bg-lilac/10 text-lilac'
                    : canWait
                      ? 'border-dashed border-white/15 text-mist/45 hover:border-lilac/50 hover:text-lilac'
                      : full
                        ? 'cursor-not-allowed border-white/5 text-mist/25 line-through'
                        : 'border-white/10 bg-white/[0.03] hover:-translate-y-0.5 hover:border-white/30'
              }`}
            >
              <span className="block font-semibold">{clock(s.start)}</span>
              <span className={`block text-xs ${full ? '' : 'text-mist/55'}`}>
                {waiting ? 'On waitlist' : canWait ? 'Full · wait' : shut ? 'Closed' : full ? 'Full' : (
                  <>
                    {s.fullPrice && <span className="mr-1 text-mist/35 line-through">{rupees(s.fullPrice)}</span>}
                    {rupees(s.price)}
                  </>
                )}
              </span>
              {s.offer && !full && (
                <span className="mt-1 block truncate rounded-full bg-lime/15 px-1.5 py-0.5 text-[10px] font-bold text-lime" title={`Happy hour: ${s.offer}`}>
                  {s.offer.includes(' and ') ? s.offer.replace(' and ', ' · ').replace(' Dinks', '') : s.offer}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Phones: the perks and partner apps sit under the times until a time is picked */}
      {startIndex === null && (
        <div className="mt-8 lg:hidden">
          <BookingOptions compact />
        </div>
      )}
      </div>

      <aside className="lg:sticky lg:top-8">
      {startIndex === null && (
        <div className="club-rise hidden lg:block">
          <BookingOptions />
        </div>
      )}
      {startIndex !== null && (
        <section className="club-slide-up mt-8 space-y-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5 lg:mt-0 lg:p-6">
          <div>
            <h2 className="text-sm font-semibold text-mist/70">How long</h2>
            <div className="mt-2 flex gap-2">
              {lengths.map((n) => (
                <button
                  key={n}
                  onClick={() => setLength(n)}
                  aria-pressed={n === length}
                  className={`flex-1 rounded-xl border py-2.5 font-semibold ${
                    n === length ? 'border-lime bg-lime text-night' : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  {(n * (day.data?.slotMinutes ?? 60)) / 60} hr
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-white/[0.04] px-4 py-3 text-sm">
            <span className="text-xl" aria-hidden>🎾</span>
            <p className="text-mist/75">
              <span className="font-semibold text-cream">We&apos;ll pick your court.</span>{' '}
              {courtsFree.length} {courtsFree.length === 1 ? 'court is' : 'courts are'} free for this time, and you&apos;ll see which one as soon as you book.
            </p>
          </div>

          {packCovers && (
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-lime/30 bg-lime/[0.06] p-4">
              <span>
                <span className="block text-sm font-semibold text-cream">Use my pack</span>
                <span className="block text-xs text-mist/60">
                  Takes {gamesNeeded} {gamesNeeded === 1 ? 'game' : 'games'}, {packGames} left. Nothing to pay.
                </span>
              </span>
              <input type="checkbox" checked={usePack} onChange={(e) => setUsePack(e.target.checked)} className="size-5 accent-[#d8f65a]" />
            </label>
          )}

          {maxChips > 0 && !payingWithPack && (
            <div>
              <div className="flex items-baseline justify-between">
                <h2 className="text-sm font-semibold text-mist/70">Use Dinks</h2>
                <span className="font-display font-bold text-lime tabular-nums">{usingChips} <span className="text-sm font-semibold text-mist/60">= {rupees(use.rupees)}</span></span>
              </div>
              <input
                type="range"
                min={0}
                max={maxChips}
                step={Math.max(1, Math.round(maxChips / 20))}
                value={usingChips}
                onChange={(e) => setChipsToUse(Number(e.target.value))}
                className="mt-3 w-full accent-[#d8f65a]"
                aria-label="Dinks to use"
              />
              <p className="mt-1 text-xs text-mist/50">
                You have {chips.data?.balance} Dinks, each worth {dinkWorth(paise)}. Up to {maxChips} can go towards this game.
              </p>
            </div>
          )}

          <div className="border-t border-white/10 pt-4 text-sm">
            <Row label={`${dayOf(date)}, ${clock(slots[startIndex].start)} to ${clock(slots[startIndex + length - 1].end)}`} value={rupees(price)} />
            {slots.slice(startIndex, startIndex + length).some((s) => s.offer) && (
              <p className="mb-1 text-xs font-semibold text-lime">
                Happy hour: {slots.slice(startIndex, startIndex + length).find((s) => s.offer)?.offer}
              </p>
            )}
            {usingChips > 0 && <Row label={`${usingChips} Dinks`} value={`−${rupees(use.rupees)}`} />}
            {payingWithPack && <Row label={`${gamesNeeded} ${gamesNeeded === 1 ? 'game' : 'games'} from your pack`} value={`−${rupees(price)}`} />}
            <Row label="Pay at the club" value={rupees(payingWithPack ? 0 : price - use.rupees)} strong />
          </div>

          {book.error && (
            <p role="alert" className="text-sm text-coral">
              {book.error instanceof ApiError ? book.error.message : 'Something went wrong. Please try again.'}
            </p>
          )}
          <button
            disabled={courtsFree.length === 0 || book.isPending}
            onClick={() => book.mutate()}
            className="w-full rounded-xl bg-lime py-3.5 font-semibold text-night transition hover:-translate-y-0.5 disabled:opacity-50"
          >
            {book.isPending ? 'Booking…' : 'Confirm booking'}
          </button>
        </section>
      )}
      </aside>
      </div>
    </main>
  )
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between py-1 ${strong ? 'font-display text-base font-bold text-cream' : 'text-mist/70'}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  )
}
