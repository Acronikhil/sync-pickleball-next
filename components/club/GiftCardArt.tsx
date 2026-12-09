'use client'

import { useState } from 'react'
import type { GiftKind } from '@/lib/club/api'
import { DinkyFigure } from '@/components/dinky/DinkyFigure'

/** "ABCDE23456" shown as "ABCDE-23456", easier to read out. */
export const showCode = (code: string) => (code.length === 10 ? `${code.slice(0, 5)}-${code.slice(5)}` : code)

/** The page a friend opens to see and claim their gift. */
export const giftLink = (code: string) => `${window.location.origin}/club/gift/?code=${code}`

interface Inside {
  kind: GiftKind
  dinks: number | null
  packName: string | null
  packGames: number | null
}

/** "500 Dinks" or "5 games (5 game pack)". */
export function giftWhat(g: Inside) {
  if (g.kind === 'DINKS') return `${(g.dinks ?? 0).toLocaleString('en-IN')} Dinks`
  const games = `${g.packGames} ${g.packGames === 1 ? 'game' : 'games'}`
  return g.packName && !g.packName.toLowerCase().includes(String(g.packGames)) ? `${g.packName}, ${games}` : games
}

/** The WhatsApp message with the link and the code. */
export function whatsappHref(g: Inside & { code: string; fromName: string; toName: string | null }) {
  const hi = g.toName ? `Hi ${g.toName}! ` : ''
  const text = `${hi}🎁 ${g.fromName} sent you a Sync Pickleball gift card: ${giftWhat(g)}.\n\nOpen this link to claim it: ${giftLink(g.code)}\n\nGift code: ${showCode(g.code)}`
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}

/** The gift card itself: court purple with a lime edge, what's inside, who it's from, and the note. */
export function GiftCardArt({ g, code }: { g: Inside & { fromName: string; toName: string | null; message: string | null }; code?: string | null }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-lime/30 bg-gradient-to-br from-court via-plum to-night p-6 shadow-[0_20px_60px_-20px_rgba(85,55,168,0.7)]">
      <div className="absolute -right-6 -top-6 size-32 rounded-full bg-lime/15 blur-2xl" aria-hidden="true" />
      <div className="absolute -bottom-3 right-3 w-24 opacity-90 sm:w-28" aria-hidden="true">
        <DinkyFigure pose="wave" className="block w-full" />
      </div>
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-lime">Sync gift card</p>
      <p className="mt-3 font-display text-3xl font-extrabold leading-tight text-cream sm:text-4xl">{giftWhat(g)}</p>
      {g.kind === 'PACK' && <p className="mt-1 text-sm text-mist/75">An hour on any court for each game</p>}
      {g.kind === 'DINKS' && <p className="mt-1 text-sm text-mist/75">For courts and the café at Sync</p>}
      <div className="mt-6 max-w-[70%] space-y-1 text-sm">
        {g.toName && <p className="text-mist/80">For <span className="font-semibold text-cream">{g.toName}</span></p>}
        <p className="text-mist/80">From <span className="font-semibold text-cream">{g.fromName}</span></p>
        {g.message && <p className="pt-2 font-serif text-lg italic leading-snug text-lilac">&ldquo;{g.message}&rdquo;</p>}
      </div>
      {code && <p className="mt-5 font-mono text-lg font-bold tracking-[0.2em] text-cream">{showCode(code)}</p>}
    </div>
  )
}

/** Send on WhatsApp, or copy the link. */
export function ShareGift({ g }: { g: Inside & { code: string; fromName: string; toName: string | null } }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <a href={whatsappHref(g)} target="_blank" rel="noopener noreferrer"
        className="club-press inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-night">
        Send on WhatsApp
      </a>
      <button type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(giftLink(g.code))
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
          } catch {
            setCopied(false)
          }
        }}
        className="club-press rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-cream hover:border-lime">
        {copied ? 'Link copied' : 'Copy link'}
      </button>
    </div>
  )
}
