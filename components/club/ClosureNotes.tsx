import type { Closure } from '@/lib/club/api'
import { addDays, dayOf, timeOf } from '@/lib/club/time'

const ZONE = 'Asia/Kolkata'

/** "YYYY-MM-DD" and whether it's exactly midnight, in India time. */
function parts(instant: string) {
  const d = new Date(instant)
  const date = d.toLocaleDateString('en-CA', { timeZone: ZONE })
  const hm = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: ZONE })
  return { date, midnight: hm === '00:00' }
}

/** When a closure runs, the way people say it: "all day Sat 6 Dec", "Sat 6 Dec, 5 pm to 9 pm". */
export function closureWhen(k: Pick<Closure, 'startsAt' | 'endsAt'>): string {
  const from = parts(k.startsAt)
  const to = parts(k.endsAt)
  if (from.midnight && to.midnight) {
    const last = addDays(to.date, -1)
    return last === from.date ? `all day ${dayOf(from.date)}` : `from ${dayOf(from.date)} to ${dayOf(last)}, all day`
  }
  if (from.date === to.date || (to.midnight && addDays(to.date, -1) === from.date)) {
    return `${dayOf(from.date)}, ${timeOf(k.startsAt)} to ${to.midnight ? 'midnight' : timeOf(k.endsAt)}`
  }
  return `from ${dayOf(from.date)} ${timeOf(k.startsAt)} to ${dayOf(to.date)} ${timeOf(k.endsAt)}`
}

export function closureWho(k: Pick<Closure, 'courtName'>): string {
  return k.courtName ? `${k.courtName} is closed` : 'The club is closed'
}

/** Whether a whole-club closure covers a slot on this day (so it's closed, not full). */
export function clubClosedAt(closures: Closure[] | undefined, date: string, start: string, minutes: number): Closure | undefined {
  const from = Date.parse(`${date}T${start.length === 5 ? `${start}:00` : start}+05:30`)
  const to = from + minutes * 60_000
  return closures?.find((k) => k.courtId === null && Date.parse(k.startsAt) < to && Date.parse(k.endsAt) > from)
}

/** The closures on a day, as notes players and the desk see above the times. */
export function ClosureNotes({ closures, className = '' }: { closures: Closure[] | undefined; className?: string }) {
  if (!closures?.length) return null
  return (
    <ul className={`space-y-2 ${className}`} role="status">
      {closures.map((k) => (
        <li key={k.id} className="rounded-xl border border-amber-300/25 bg-amber-300/[0.07] px-3 py-2 text-sm">
          <span className="font-semibold text-amber-200">{k.reason}</span>
          <span className="block text-mist/70">
            {closureWho(k)} {closureWhen(k)}.
          </span>
        </li>
      ))}
    </ul>
  )
}
