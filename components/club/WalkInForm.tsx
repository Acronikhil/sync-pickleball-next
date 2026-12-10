'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError, api, post, type Availability, type Booking } from '@/lib/club/api'
import { Select } from '@/components/club/Select'
import { ClosureNotes } from '@/components/club/ClosureNotes'
import { clock, dayOf, rupees } from '@/lib/club/time'

/** Book a court for someone at the desk or on the phone. The slot under way can still be booked. */
export function WalkInForm({ date, onDone }: { date: string; onDone: (b: Booking) => void }) {
  const queries = useQueryClient()
  const day = useQuery({ queryKey: ['desk-slots', date], queryFn: () => api<Availability>(`/staff/bookings/slots?date=${date}`) })
  const [start, setStart] = useState('')
  const [length, setLength] = useState(1)
  const [court, setCourt] = useState('')
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')

  const slots = (day.data?.slots ?? []).filter((s) => s.freeCourts.length > 0)
  const chosen = slots.find((s) => s.start === start)
  const courts = (day.data?.courts ?? []).filter((c) => chosen?.freeCourts.includes(c.id))
  const courtId = courts.some((c) => c.id === court) ? court : (courts[0]?.id ?? '')
  const all = day.data?.slots ?? []
  const from = all.findIndex((s) => s.start === start)
  const price = from < 0 ? 0 : all.slice(from, from + length).reduce((sum, s) => sum + s.price, 0)

  const book = useMutation({
    mutationFn: () => post<Booking>('/staff/bookings', { courtId, date, start, slots: length, phone: phone || undefined, name: name || undefined }),
    onSuccess: (b) => {
      queries.invalidateQueries({ queryKey: ['desk'] })
      queries.invalidateQueries({ queryKey: ['desk-slots'] })
      queries.invalidateQueries({ queryKey: ['availability'] })
      onDone(b)
    },
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    book.mutate()
  }

  const field = 'mt-1.5 w-full rounded-xl border border-white/15 bg-night/60 px-3 py-2.5 outline-none focus:border-lime'
  return (
    <form onSubmit={submit} className="mt-4 space-y-3 rounded-2xl border border-lime/30 bg-lime/[0.04] p-4 text-sm">
      <p className="font-display font-bold">Walk-in for {dayOf(date)}</p>
      <ClosureNotes closures={day.data?.closures} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div>
          <span className="text-mist/70">Start</span>
          <Select
            className="mt-1.5"
            label="Start time"
            placeholder="Pick a time"
            value={start}
            options={slots.map((s) => ({ value: s.start, label: clock(s.start), hint: `${s.freeCourts.length} free` }))}
            onChange={setStart}
          />
        </div>
        <div>
          <span className="text-mist/70">Hours</span>
          <Select className="mt-1.5" label="Hours" value={length} options={[1, 2, 3].map((n) => ({ value: n, label: `${n} hr` }))} onChange={setLength} />
        </div>
        <div className="col-span-2">
          <span className="text-mist/70">Court</span>
          <Select
            className="mt-1.5"
            label="Court"
            placeholder="Pick a time first"
            value={courtId}
            options={courts.map((c) => ({ value: c.id, label: c.name }))}
            onChange={setCourt}
            disabled={!chosen}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-mist/70">Mobile number</span>
          <input className={field} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" />
        </label>
        <label className="block">
          <span className="text-mist/70">Name</span>
          <input className={field} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Who's playing" />
        </label>
      </div>
      <p className="text-xs text-mist/50">
        With a number, a Sync member earns Dinks for this game. If they're not a member yet, it shows up in their games when they join.
      </p>
      {chosen && price > 0 && <p className="font-semibold">Collect {rupees(price)} at the desk.</p>}
      {book.error && (
        <p role="alert" className="text-coral">
          {book.error instanceof ApiError ? book.error.message : 'Could not book. Please try again.'}
        </p>
      )}
      <button disabled={!start || !courtId || (!phone && !name) || book.isPending} className="w-full rounded-xl bg-lime py-2.5 font-semibold text-night disabled:opacity-50">
        {book.isPending ? 'Booking…' : 'Book it'}
      </button>
    </form>
  )
}
