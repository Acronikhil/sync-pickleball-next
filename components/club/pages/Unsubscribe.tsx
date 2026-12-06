'use client'

import { useEffect, useState } from 'react'
import { ApiError, post } from '@/lib/club/api'
import { DinkyFigure } from '@/components/dinky/DinkyFigure'

/**
 * Where "Stop club news" in an email lands. It takes a tap to leave, not just
 * opening the link, because mail scanners open links in emails on their own.
 * No sign-in: the link itself says who it is.
 */
export function Unsubscribe() {
  const [token, setToken] = useState<string | null | undefined>(undefined)
  const [state, setState] = useState<'ask' | 'busy' | 'done'>('ask')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get('token'))
  }, [])

  async function stop() {
    if (!token) return
    setState('busy')
    setError(null)
    try {
      await post('/public/unsubscribe', { token })
      setState('done')
    } catch (e) {
      setState('ask')
      setError(e instanceof ApiError ? e.message : 'That didn’t work. Please try again in a moment.')
    }
  }

  return (
    <main className="mx-auto grid min-h-svh max-w-md place-items-center px-5 py-12 text-center">
      <div className="w-full rounded-3xl border border-white/10 bg-[#120c25] p-7">
        <DinkyFigure pose={state === 'done' ? 'wave' : 'idle'} className="mx-auto block w-24" />
        {state === 'done' ? (
          <>
            <h1 className="mt-4 font-display text-2xl font-extrabold">You won&apos;t get club news any more</h1>
            <p className="mt-3 text-mist/70">
              We&apos;ll still send what you need, like booking confirmations and your order being ready. Changed your mind? Turn club news back on in your details.
            </p>
            <a href="/" className="mt-6 inline-block rounded-full bg-lime px-6 py-2.5 font-semibold text-night">Back to the site</a>
          </>
        ) : token === null ? (
          <>
            <h1 className="mt-4 font-display text-2xl font-extrabold">This link looks incomplete</h1>
            <p className="mt-3 text-mist/70">Please use the &quot;Stop club news&quot; link from the bottom of one of our emails.</p>
          </>
        ) : (
          <>
            <h1 className="mt-4 font-display text-2xl font-extrabold">Stop club news?</h1>
            <p className="mt-3 text-mist/70">
              No more emails about events, offers and what&apos;s on at Sync. Booking confirmations and order updates still come through.
            </p>
            <button
              onClick={stop}
              disabled={state === 'busy' || !token}
              className="club-press mt-6 w-full rounded-full bg-lime py-3 font-semibold text-night disabled:opacity-50"
            >
              {state === 'busy' ? 'One moment…' : 'Stop club news'}
            </button>
            <a href="/" className="mt-3 inline-block text-sm text-mist/55 underline underline-offset-4">Keep getting them</a>
            {error && <p className="mt-3 text-sm text-coral" role="alert">{error}</p>}
          </>
        )}
      </div>
    </main>
  )
}
