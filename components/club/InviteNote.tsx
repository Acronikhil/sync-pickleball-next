'use client'

import { useEffect, useState } from 'react'
import { captureInviteLink, savedInviteCode } from '@/lib/club/referral'

/** On an invite link, keeps the friend's code and says so. */
export function InviteNote() {
  const [code, setCode] = useState('')
  useEffect(() => {
    captureInviteLink()
    setCode(savedInviteCode())
  }, [])
  if (!code) return null
  return (
    <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-lime/40 bg-lime/10 px-4 py-2 text-sm font-semibold text-lime">
      🎉 A friend invited you. Code {code} is saved, so you'll both get bonus Dinks after your first game.
    </p>
  )
}
