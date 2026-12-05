/**
 * Chart colours, checked with the data-viz palette validator against the
 * card surface (#120c25): lightness band, chroma, colour-blind separation
 * (worst adjacent ΔE 9.4), normal-vision separation (24.6) and 3:1 contrast
 * all pass. Always used in this order, and a colour always means the same
 * thing: slot 1 courts, slot 2 café.
 */
export const SERIES = {
  violet: '#9085e9',
  aqua: '#199e70',
  orange: '#d95926',
  blue: '#3987e5',
} as const

export const COURTS = SERIES.violet
export const CAFE = SERIES.aqua
export const CHANNEL_COLORS: Record<string, string> = {
  SITE: SERIES.violet,
  DISTRICT: SERIES.aqua,
  HUDLE: SERIES.orange,
  WALKIN: SERIES.blue,
}
export const CHANNEL_NAMES: Record<string, string> = {
  SITE: 'Sync app',
  DISTRICT: 'District',
  HUDLE: 'Hudle',
  WALKIN: 'Walk-in',
}

/** The card surface, used for the 2px gaps between touching marks. */
export const SURFACE = '#120c25'

export const axis = { stroke: 'rgba(233,227,255,0.45)', fontSize: 11, tickLine: false, axisLine: false } as const
export const grid = { stroke: 'rgba(255,255,255,0.06)', vertical: false } as const

/** ₹1,23,456, and −₹50,000 for a loss. */
export const money = (n: number) => `${n < 0 ? '−' : ''}₹${Math.abs(Math.round(n)).toLocaleString('en-IN')}`
/** Short money for axis ticks: ₹1.2k, ₹15k, ₹1.1L, −₹50k. */
export const moneyShort = (n: number): string => {
  if (n < 0) return `−${moneyShort(-n)}`
  return n >= 100000 ? `₹${(n / 100000).toFixed(n >= 1000000 ? 0 : 1)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `₹${n}`
}

export const shortDay = (iso: string) =>
  new Date(`${iso}T12:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
