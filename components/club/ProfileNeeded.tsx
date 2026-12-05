'use client'

import Link from 'next/link'

/** Shown instead of booking or the café until the player's profile is complete. */
export function ProfileNeeded({ to }: { to: string }) {
  return (
    <main className="mx-auto max-w-md px-5 pb-16 pt-16 text-center">
      <h1 className="font-display text-2xl font-extrabold tracking-tight">One quick thing first</h1>
      <p className="mt-3 text-mist/70">
        To {to}, add your mobile number and birthday. The front desk uses your number to find your bookings.
      </p>
      <Link
        href="/club/profile"
        className="mt-8 inline-block rounded-xl bg-lime px-6 py-3.5 font-semibold text-night transition hover:-translate-y-0.5"
      >
        Add my details
      </Link>
    </main>
  )
}
