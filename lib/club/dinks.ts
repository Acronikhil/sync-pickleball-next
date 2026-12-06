'use client'

import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/club/api'

/**
 * What one Dink is worth, set by the admin (in paise: 100 is ₹1). Spending
 * uses it; the same rules as the API, so what the screen shows is what the
 * player gets: whole rupees off, and no Dinks spent on part of a rupee.
 */
export function useDinkValue() {
  const q = useQuery({ queryKey: ['dink-value'], queryFn: () => api<{ paisePerDink: number }>('/public/dinks'), staleTime: 300_000 })
  return q.data?.paisePerDink
}

export const rupeesFor = (dinks: number, paise: number) => Math.floor((dinks * paise) / 100)

export const dinksFor = (rupees: number, paise: number) => Math.ceil((rupees * 100) / paise)

/** Up to `dinks` Dinks on something, covering at most `capRupees`: the Dinks actually taken and the rupees off. */
export function dinkUse(dinks: number, capRupees: number, paise: number) {
  const rupees = Math.min(rupeesFor(dinks, paise), Math.max(0, capRupees))
  return { dinks: rupees === 0 ? 0 : dinksFor(rupees, paise), rupees }
}

/** "₹1", "₹0.50", "₹2.25": one Dink's worth, for labels. */
export function dinkWorth(paise: number) {
  return paise % 100 === 0 ? `₹${paise / 100}` : `₹${(paise / 100).toFixed(2)}`
}
