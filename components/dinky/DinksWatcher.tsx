'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type ChipRow, type Chips } from '@/lib/club/api'
import { dinky } from '@/lib/dinky/controller'

/** What Dinky says as he hands the Dinks over, by why they were credited. */
const WHY: Record<string, string> = {
  WELCOME: 'Welcome to the club!',
  BOOKING: 'For your game',
  REFERRAL: 'For bringing a friend',
  BIRTHDAY: 'Happy birthday!',
  STREAK: 'For playing every week!',
  CHALLENGE: 'Challenge done!',
  WINBACK: 'We missed you!',
  GIFT: 'A gift from a friend!',
  EVENT: 'For playing the event',
  CAFE: 'From your café order',
  ADJUST: 'A little extra from us',
}

/** On a first visit, credits this recent still count as new (the welcome gift, say). */
const FRESH_FOR = 15 * 60_000
/** Look for new Dinks this often while the page is open (and on coming back to the tab). */
const CHECK_EVERY = 45_000

const seenKey = (userId: string) => `dinky-dinks-seen:${userId}`

/**
 * Dinky hands over coins when Dinks land in the player's account. It reads
 * the real Dinks history (the same ledger as the wallet), remembers the
 * newest entry already celebrated, and asks for GIFT for anything credited
 * since. Spending, expiry and take-backs never trigger it.
 */
export function DinksWatcher({ userId }: { userId: string }) {
  const chips = useQuery({
    queryKey: ['chips'],
    queryFn: () => api<Chips>('/me/chips'),
    refetchInterval: CHECK_EVERY,
  })
  // Dinky himself is decoration, so screen readers hear the news here.
  const [said, setSaid] = useState('')

  useEffect(() => {
    const history = chips.data?.history
    if (!history) return
    const time = (r: ChipRow) => new Date(r.createdAt).getTime()
    const newest = history.reduce((t, r) => Math.max(t, time(r)), 0)

    let seen: number
    try {
      seen = Number(localStorage.getItem(seenKey(userId)) ?? NaN)
    } catch {
      return
    }
    if (!Number.isFinite(seen)) seen = Date.now() - FRESH_FOR

    const fresh = history.filter((r) => r.delta > 0 && WHY[r.reason] && time(r) > seen).sort((a, b) => time(a) - time(b))
    if (newest > seen) {
      try {
        localStorage.setItem(seenKey(userId), String(newest))
      } catch {}
    }
    if (fresh.length === 0) return

    const amount = fresh.reduce((n, r) => n + r.delta, 0)
    const last = fresh[fresh.length - 1]
    // Give the page a moment to settle so he isn't mid-hop when it lands.
    // (Not cancelled on re-render: these Dinks are already marked as seen.)
    // If something bigger is playing (a celebration), wait for it to finish.
    const give = (tries: number) => {
      if (dinky.request('GIFT', { gift: { amount, label: WHY[last.reason] } }) || tries <= 0) return
      window.setTimeout(() => give(tries - 1), 1500)
    }
    window.setTimeout(() => give(4), 600)
    setSaid(`You got ${amount} Dinks. ${WHY[last.reason]}`)
  }, [chips.data, userId])

  return (
    <p role="status" className="sr-only">
      {said}
    </p>
  )
}
