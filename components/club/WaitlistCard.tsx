'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { api, post, type WaitEntry } from '@/lib/club/api'

/**
 * The member's waitlist on their home page: anything that just opened up
 * (book it before someone else does), and what they're still waiting for.
 */
export function WaitlistCard() {
  const queries = useQueryClient()
  const q = useQuery({ queryKey: ['waitlist'], queryFn: () => api<WaitEntry[]>('/me/waitlist'), refetchInterval: 60_000 })
  const leave = useMutation({
    mutationFn: (id: string) => post(`/me/waitlist/${id}/leave`),
    onSuccess: () => queries.invalidateQueries({ queryKey: ['waitlist'] }),
  })
  const list = q.data ?? []
  if (list.length === 0) return null
  const open = list.filter((w) => w.status === 'NOTIFIED')
  const waiting = list.filter((w) => w.status === 'WAITING')

  return (
    <section className={`club-rise rounded-3xl border p-5 lg:col-span-2 ${open.length ? 'border-lime/40 bg-lime/[0.07]' : 'border-white/10 bg-white/[0.03]'}`}>
      {open.length > 0 && (
        <>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-lime">Just opened up</p>
          <ul className="mt-2 space-y-2">
            {open.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-lg font-bold">{w.eventId ? w.what : `A court at ${w.what}`}</span>
                <Link href={w.eventId ? '/club/events' : '/club/book'} className="club-press rounded-full bg-lime px-4 py-2 text-sm font-semibold text-night">
                  {w.eventId ? 'Sign up now' : 'Book it now'}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-mist/55">Whoever books first gets it.</p>
        </>
      )}
      {waiting.length > 0 && (
        <div className={open.length ? 'mt-4 border-t border-white/10 pt-3' : ''}>
          <p className="text-sm font-semibold text-mist/75">On the waitlist</p>
          <ul className="mt-1 space-y-1 text-sm text-mist/65">
            {waiting.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-2">
                <span>{w.eventId ? w.what : `A court at ${w.what}`}</span>
                <button type="button" onClick={() => leave.mutate(w.id)} className="text-xs text-mist/45 hover:text-coral">Leave</button>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-mist/45">We&apos;ll tell you the moment it frees up.</p>
        </div>
      )}
    </section>
  )
}
