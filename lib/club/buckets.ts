import type { InsightDay } from '@/lib/club/api'
import { shortDay } from './chartTheme'

/** Days grouped so a long range stays readable: by day, by week, or by month. */
export function bucket(days: InsightDay[]) {
  const size = days.length <= 31 ? 'day' : days.length <= 92 ? 'week' : 'month'
  if (size === 'day') return { size, rows: days.map((d) => ({ ...d, label: shortDay(d.day) })) }
  const groups = new Map<string, InsightDay & { label: string }>()
  for (const d of days) {
    const date = new Date(`${d.day}T12:00:00Z`)
    let key: string
    let label: string
    if (size === 'week') {
      const monday = new Date(date)
      monday.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
      key = monday.toISOString().slice(0, 10)
      label = `w/c ${shortDay(key)}`
    } else {
      key = d.day.slice(0, 7)
      label = date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' })
    }
    const g = groups.get(key) ?? { day: key, label, signups: 0, games: 0, courtRevenue: 0, cafeRevenue: 0, cafeOrders: 0 }
    g.signups += d.signups
    g.games += d.games
    g.courtRevenue += d.courtRevenue
    g.cafeRevenue += d.cafeRevenue
    g.cafeOrders += d.cafeOrders
    groups.set(key, g)
  }
  return { size, rows: [...groups.values()] }
}
