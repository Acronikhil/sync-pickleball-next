'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError, api, post, type ReferralSummary } from '@/lib/club/api'
import { inviteLink } from '@/lib/club/referral'

const STATUS = {
  PENDING: ['Joined, first game to go', 'text-mist/60'],
  REWARDED: ['Played! You earned', 'text-lime'],
  CAPPED: ['Played (monthly limit reached)', 'text-mist/60'],
} as const

/** Your invite link, the friends who joined with it, and a box to enter a friend's code. */
export function ReferralCard() {
  const queries = useQueryClient()
  const ref = useQuery({ queryKey: ['referrals'], queryFn: () => api<ReferralSummary>('/me/referrals') })
  const [code, setCode] = useState('')
  const [copied, setCopied] = useState(false)
  const apply = useMutation({
    mutationFn: () => post<ReferralSummary>('/me/referrals', { code }),
    onSuccess: (data) => queries.setQueryData(['referrals'], data),
  })

  const r = ref.data
  if (!r) return null
  const link = inviteLink(r.code)
  const message = `Come play pickleball with me at Sync! Join with my link and we both get bonus Dinks after your first game: ${link}`

  async function share() {
    if (navigator.share) {
      await navigator.share({ text: message }).catch(() => {})
    } else {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <section className="mt-5 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display font-bold">Bring a friend, both of you earn</p>
          <p className="mt-1 text-sm text-mist/70">
            They get {r.friendChips} Dinks and you get {r.referrerChips} once they play their first game.
          </p>
        </div>
        {r.earned > 0 && (
          <span className="shrink-0 rounded-full bg-lime/15 px-3 py-1 text-sm font-semibold text-lime">+{r.earned}</span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-night px-4 py-3">
        <span className="font-display text-xl tracking-[0.2em] text-lime">{r.code}</span>
        <div className="flex gap-2">
          <button onClick={share} className="rounded-lg border border-white/15 px-3 py-1.5 text-sm">
            {copied ? 'Copied!' : 'Share link'}
          </button>
          <a
            className="rounded-lg bg-lime px-3 py-1.5 text-sm font-semibold text-night"
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
        </div>
      </div>

      {r.friends.length > 0 && (
        <ul className="mt-4 space-y-1.5 text-sm">
          {r.friends.map((f, i) => {
            const [label, cls] = STATUS[f.status]
            return (
              <li key={i} className="flex justify-between">
                <span>{f.name}</span>
                <span className={cls}>
                  {label}
                  {f.status === 'REWARDED' && ` ${r.referrerChips}`}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {r.invitedBy && <p className="mt-4 text-xs text-mist/50">You joined with {r.invitedBy}'s code.</p>}

      {r.canEnterCode && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (code) apply.mutate()
          }}
          className="mt-4 border-t border-white/10 pt-4"
        >
          <label className="text-sm text-mist/70" htmlFor="friend-code">
            Did a friend invite you? Add their code before your first game.
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="friend-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase())}
              maxLength={12}
              placeholder="ABC123"
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-night/60 px-3 py-2 font-display uppercase tracking-[0.2em] outline-none focus:border-lime"
            />
            <button disabled={!code || apply.isPending} className="rounded-xl bg-lime px-4 font-semibold text-night disabled:opacity-50">
              Add
            </button>
          </div>
          {apply.error && (
            <p role="alert" className="mt-2 text-sm text-coral">
              {apply.error instanceof ApiError ? apply.error.message : 'Could not add the code.'}
            </p>
          )}
        </form>
      )}
    </section>
  )
}
