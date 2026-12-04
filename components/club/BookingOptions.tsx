'use client'

import { useQuery } from '@tanstack/react-query'
import { api, type PartnerLinks } from '@/lib/club/api'

const PERKS: [string, string, string][] = [
  ['🪙', 'Dinks straight away', '5% of the price back as Dinks, at least 20 an hour, added when you play.'],
  ['💸', 'Pay with Dinks', 'Dinks can cover up to half the court price.'],
  ['↩️', 'Free cancellation', 'Cancel up to 6 hours before and any Dinks you used come back.'],
  ['☕', 'Café to your court', 'Order drinks and food to your court, ready when your game ends.'],
  ['🧾', 'No booking fee', 'You pay the court price and nothing on top.'],
]

/**
 * Why booking here is the better deal, plus a way out to District and Hudle
 * for people who prefer them (they still earn Dinks by adding the booking ID).
 */
export function BookingOptions({ compact = false }: { compact?: boolean }) {
  const links = useQuery({ queryKey: ['partners'], queryFn: () => api<PartnerLinks>('/public/partners'), staleTime: 10 * 60_000 })

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-lime/25 bg-gradient-to-br from-lime/[0.07] to-transparent p-5">
        <h2 className="font-display text-base font-bold">Why book here</h2>
        <ul className={`club-stagger mt-3 grid gap-3 ${compact ? 'sm:grid-cols-2' : ''}`}>
          {PERKS.map(([icon, title, body]) => (
            <li key={title} className="flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/5 text-base" aria-hidden>{icon}</span>
              <span className="text-sm">
                <span className="font-semibold text-cream">{title}</span>
                <span className="block text-mist/60">{body}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl border border-white/10 p-5">
        <h2 className="font-display text-base font-bold">Prefer District or Hudle?</h2>
        <p className="mt-1 text-sm text-mist/60">
          Book there if you like. Then add the booking ID in My games, and you still earn Dinks once the desk checks it.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[
            ['District', links.data?.districtUrl],
            ['Hudle', links.data?.hudleUrl],
          ].map(([name, href]) => (
            <a
              key={name}
              href={href ?? '#'}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!href}
              className="club-press flex items-center justify-center gap-1.5 rounded-xl border border-white/15 py-2.5 text-sm font-semibold transition-colors hover:border-white/40"
            >
              Book on {name}
              <svg viewBox="0 0 20 20" className="size-3.5 text-mist/50" aria-hidden>
                <path d="M7 13 13 7M8 7h5v5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}
