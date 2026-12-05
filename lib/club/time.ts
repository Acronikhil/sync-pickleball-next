/** Dates and times shown the way people at the club read them (India time). */

const ZONE = 'Asia/Kolkata'

/** Today's date in India as YYYY-MM-DD. */
export function todayIso(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: ZONE })
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** "18:00:00" -> "6 pm", "18:30:00" -> "6:30 pm" */
export function clock(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h >= 12 ? 'pm' : 'am'
  const hour = h % 12 === 0 ? 12 : h % 12
  return m ? `${hour}:${String(m).padStart(2, '0')} ${suffix}` : `${hour} ${suffix}`
}

/** A timestamp as "6 pm". */
export function timeOf(instant: string): string {
  return new Date(instant)
    .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: ZONE })
    .replace(':00', '')
    .toLowerCase()
}

/** "Sat 6 Dec" */
export function dayOf(instantOrIso: string): string {
  const d = instantOrIso.length === 10 ? new Date(`${instantOrIso}T12:00:00+05:30`) : new Date(instantOrIso)
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: ZONE })
}

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`
