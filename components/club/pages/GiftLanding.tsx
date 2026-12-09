'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ApiError, api, post, type GiftPreview, type GiftRedeemed } from '@/lib/club/api'
import { useAuth } from '@/lib/club/auth'
import { GiftCardArt, giftWhat } from '@/components/club/GiftCardArt'
import { BallLoader } from '@/components/club/motion'

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })

/**
 * The page a gift link opens: the card, who it's from and the note, open to
 * anyone. Signed in, one tap adds it to their account. Signed out, they sign
 * in (or join) first and the code comes with them.
 */
export function GiftLanding() {
  const { me } = useAuth()
  const [code, setCode] = useState<string | null>(null)
  useEffect(() => {
    setCode((new URLSearchParams(window.location.search).get('code') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''))
  }, [])
  const gift = useQuery({
    queryKey: ['gift', code],
    queryFn: () => api<GiftPreview>(`/public/gifts/${code}`),
    enabled: !!code,
    retry: false,
  })
  const claim = useMutation({ mutationFn: () => post<GiftRedeemed>('/me/gifts/redeem', { code }) })

  const g = gift.data
  const notFound = code === '' || gift.error

  return (
    <main className="mx-auto max-w-xl px-5 pb-20 pt-6">
      <div className="flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo.png" alt="" className="size-9 rounded-full" />
          <span className="font-display font-bold">Sync <span className="text-lime">Pickleball</span></span>
        </Link>
        <Link href="/club" className="text-sm text-mist/60 hover:text-cream">Sync Club →</Link>
      </div>

      {gift.isLoading && <div className="mt-20 grid place-items-center"><BallLoader label="Opening your gift" /></div>}

      {notFound && (
        <div className="mt-16 text-center">
          <h1 className="font-display text-2xl font-extrabold">We couldn&apos;t find that gift</h1>
          <p className="mt-3 text-mist/65">Please check the link, or type the code in Sync Club under Gift cards.</p>
          <Link href="/club/gifts" className="club-press mt-6 inline-block rounded-full bg-lime px-6 py-3 font-bold text-night">Enter a code</Link>
        </div>
      )}

      {g && (
        <div className="club-rise mt-8">
          <h1 className="text-center font-display text-2xl font-extrabold sm:text-3xl">
            {g.toName ? `${g.toName}, you` : 'You'}&apos;ve got a gift from {g.fromName}
          </h1>
          <div className="mt-6">
            <GiftCardArt g={g} />
          </div>

          <div className="mt-6 text-center">
            {claim.data ? (
              <div role="status">
                <p className="font-display text-xl font-bold text-lime">It&apos;s yours!</p>
                <p className="mt-1 text-mist/70">
                  {giftWhat(claim.data)} {claim.data.kind === 'DINKS' ? 'are in your Dinks.' : 'are ready to book with.'}
                </p>
                <Link href={claim.data.kind === 'DINKS' ? '/club' : '/club/book'}
                  className="club-press mt-4 inline-block rounded-full bg-lime px-6 py-3 font-bold text-night">
                  {claim.data.kind === 'DINKS' ? 'See my Dinks' : 'Book a court'}
                </Link>
              </div>
            ) : g.state === 'REDEEMED' ? (
              <p className="text-mist/70">This gift has already been claimed.</p>
            ) : g.state === 'EXPIRED' ? (
              <p className="text-mist/70">This gift ran out after a year. Please ask at the club, they may still help.</p>
            ) : g.state !== 'READY' ? (
              <p className="text-mist/70">This gift isn&apos;t ready yet.</p>
            ) : me ? (
              <>
                <button onClick={() => claim.mutate()} disabled={claim.isPending}
                  className="club-press rounded-full bg-lime px-8 py-3 font-bold text-night disabled:opacity-50">
                  {claim.isPending ? 'Adding…' : 'Add it to my account'}
                </button>
                {claim.error && <p className="mt-3 text-sm text-coral" role="alert">{claim.error instanceof ApiError ? claim.error.message : 'That didn’t work. Please try again.'}</p>}
              </>
            ) : me === null ? (
              <>
                <Link href={`/club/gifts/?claim=${code}`} className="club-press inline-block rounded-full bg-lime px-8 py-3 font-bold text-night">
                  Sign in to claim it
                </Link>
                <p className="mt-3 text-sm text-mist/55">New to Sync? Signing in with Google makes your account in a minute.</p>
              </>
            ) : null}
            {g.state === 'READY' && g.expiresAt && !claim.data && (
              <p className="mt-4 text-xs text-mist/45">Claim it by {day(g.expiresAt)}.</p>
            )}
          </div>
        </div>
      )}
    </main>
  )
}
