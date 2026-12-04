'use client'

import type { BookingStatus } from '@/lib/club/api'

const LOOK: Record<BookingStatus, [string, string]> = {
  CONFIRMED: ['Booked', 'bg-lime/15 text-lime'],
  PLAYED: ['Played', 'bg-court/30 text-lilac'],
  CANCELLED: ['Cancelled', 'bg-white/5 text-mist/50'],
  NO_SHOW: ['Missed', 'bg-coral/15 text-coral'],
  CLAIMED: ['Being checked', 'bg-amber-300/15 text-amber-200'],
  REJECTED: ['Not found', 'bg-coral/15 text-coral'],
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  const [label, cls] = LOOK[status]
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{label}</span>
}
