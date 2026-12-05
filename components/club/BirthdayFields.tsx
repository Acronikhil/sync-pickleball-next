'use client'

import { useEffect, useState } from 'react'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const daysIn = (month: number, year: number) => new Date(year || 2000, month, 0).getDate()

/**
 * A birthday as three dropdowns: day, month, year. Easier than a phone's date
 * picker, which opens on today and makes you scroll back decades, and it
 * always says what it's asking for. `value` and `onChange` use "YYYY-MM-DD",
 * or "" until all three are picked. Years match what the API accepts
 * (between 5 and 100 years ago).
 */
export function BirthdayFields({
  value,
  onChange,
  disabled = false,
  invalid = false,
}: {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  invalid?: boolean
}) {
  const [y, m, d] = value ? value.split('-').map(Number) : [0, 0, 0]
  const [parts, setParts] = useState({ day: d, month: m, year: y })

  // Keep in step if the saved birthday arrives later.
  useEffect(() => {
    if (value) setParts({ day: d, month: m, year: y })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  function set(next: Partial<typeof parts>) {
    const p = { ...parts, ...next }
    // 31 April doesn't exist: pull the day back to the end of the month.
    if (p.day && p.month && p.day > daysIn(p.month, p.year)) p.day = daysIn(p.month, p.year)
    setParts(p)
    onChange(p.day && p.month && p.year ? `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}` : '')
  }

  const thisYear = new Date().getFullYear()
  const years = Array.from({ length: 96 }, (_, i) => thisYear - 5 - i)
  const days = Array.from({ length: parts.month ? daysIn(parts.month, parts.year) : 31 }, (_, i) => i + 1)
  const box = `club-field club-select w-full ${invalid ? 'border-coral' : ''}`

  return (
    <div className="mt-2 grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
      <select aria-label="Day" className={box} value={parts.day || ''} disabled={disabled} onChange={(e) => set({ day: Number(e.target.value) })}>
        <option value="" disabled>Day</option>
        {days.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <select aria-label="Month" className={box} value={parts.month || ''} disabled={disabled} onChange={(e) => set({ month: Number(e.target.value) })}>
        <option value="" disabled>Month</option>
        {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
      </select>
      <select aria-label="Year" className={box} value={parts.year || ''} disabled={disabled} onChange={(e) => set({ year: Number(e.target.value) })}>
        <option value="" disabled>Year</option>
        {years.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
    </div>
  )
}
