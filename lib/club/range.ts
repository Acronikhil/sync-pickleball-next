import { addDays, todayIso } from './time'

/** "Last N days" as from/to query parameters, ending today. */
export function lastDays(days: number) {
  const to = todayIso()
  return { from: addDays(to, -(days - 1)), to, query: `from=${addDays(to, -(days - 1))}&to=${to}` }
}
