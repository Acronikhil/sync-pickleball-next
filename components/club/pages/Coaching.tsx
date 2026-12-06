'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError, api, post, type Coach, type EventBoard } from '@/lib/club/api'
import { Page, PageHeader } from '@/components/club/ui'
import { BallLoader } from '@/components/club/motion'
import { DinkyFigure } from '@/components/dinky/DinkyFigure'
import { EventCard } from '@/components/club/pages/Events'

/**
 * Coaching: the club's coaches, and their upcoming sessions (private lessons
 * and group clinics). Signing up, paying and dropping out work like events.
 */
export function Coaching() {
  const queries = useQueryClient()
  const coaches = useQuery({ queryKey: ['coaches'], queryFn: () => api<Coach[]>('/public/coaches') })
  const board = useQuery({ queryKey: ['events'], queryFn: () => api<EventBoard>('/events') })
  const [error, setError] = useState<{ id: string; text: string } | null>(null)
  const act = useMutation({
    mutationFn: ({ id, what }: { id: string; what: 'register' | 'cancel' }) => post<EventBoard>(`/me/events/${id}/${what}`),
    onSuccess: (data) => {
      setError(null)
      queries.setQueryData(['events'], data)
    },
    onError: (e, v) => setError({ id: v.id, text: e instanceof ApiError ? e.message : 'Something went wrong. Please try again.' }),
  })

  const sessions = (board.data?.upcoming ?? []).filter((e) => e.coachId)
  const loading = coaches.isPending || board.isPending

  return (
    <Page>
      <PageHeader title="Coaching" note="Learn from Sync's coaches: private lessons and small group clinics, for every level." />
      {loading && (
        <div className="mt-16">
          <BallLoader label="Loading coaching" />
        </div>
      )}

      {coaches.data && coaches.data.length > 0 && (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {coaches.data.map((c) => {
            const count = sessions.filter((s) => s.coachId === c.id).length
            return (
              <li key={c.id} className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lilac/20 font-display text-lg font-bold text-lilac">
                    {c.name.replace(/^coach\s+/i, '').charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-bold">{c.name}</p>
                    {c.specialty && <p className="text-sm text-lime">{c.specialty}</p>}
                  </div>
                </div>
                {c.bio && <p className="mt-3 text-sm text-mist/70">{c.bio}</p>}
                <p className="mt-3 text-xs text-mist/50">
                  {count === 0 ? 'No sessions on the calendar right now. Ask at the desk for a lesson.' : `${count} upcoming ${count === 1 ? 'session' : 'sessions'} below`}
                </p>
              </li>
            )
          })}
        </ul>
      )}

      {!loading && sessions.length === 0 && (
        <div className="mt-10 flex flex-col items-center text-center">
          <DinkyFigure pose="paddle" className="block w-24" />
          <p className="mt-3 font-display text-lg font-bold">No coaching sessions coming up</p>
          <p className="mt-1 text-sm text-mist/60">New lessons and clinics show up here first.</p>
        </div>
      )}

      {sessions.length > 0 && (
        <>
          <h2 className="mt-10 font-display text-xl font-bold">Upcoming sessions</h2>
          <ul className="mt-3 grid gap-4 lg:grid-cols-2">
            {sessions.map((e) => (
              <EventCard
                key={e.id}
                event={e}
                busy={act.isPending && act.variables?.id === e.id}
                error={error?.id === e.id ? error.text : null}
                onRegister={() => act.mutate({ id: e.id, what: 'register' })}
                onCancel={() => window.confirm(`Drop out of ${e.title}?`) && act.mutate({ id: e.id, what: 'cancel' })}
              />
            ))}
          </ul>
        </>
      )}
      <div className="h-16" />
    </Page>
  )
}
