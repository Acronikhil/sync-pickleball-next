'use client'

import { useState } from 'react'
import { ApiError, download } from '@/lib/club/api'
import { addDays, todayIso } from '@/lib/club/time'

type Kind = 'bookings' | 'cafe' | 'packs' | 'gifts' | 'dinks' | 'expenses' | 'players'

const SHEETS: { kind: Kind; title: string; about: string }[] = [
  { kind: 'bookings', title: 'Bookings', about: 'Every game in those days: the court, the player, how it was booked and paid, the price and any Dinks used.' },
  { kind: 'cafe', title: 'Café orders', about: 'Each order with what was in it, the total, Dinks used and how it was paid.' },
  { kind: 'packs', title: 'Game packs sold', about: 'Who bought which pack, the price and how they paid. A pack claimed from a gift card shows ₹0, because that money came in with the gift card.' },
  { kind: 'gifts', title: 'Gift cards sold', about: 'Who bought them, the price, and whether the friend has claimed it. The codes are left out, so the file can\u2019t be used to claim one.' },
  { kind: 'dinks', title: 'Dinks', about: 'Every Dink earned, spent, expired or changed by the club, with who it was for.' },
  { kind: 'expenses', title: 'Expenses', about: 'What the club spent, by category, as entered on the Expenses page.' },
]

/** Start of the Indian financial year (1 April) that the date falls in. */
function yearStart(iso: string) {
  const y = Number(iso.slice(0, 4))
  return Number(iso.slice(5, 7)) >= 4 ? `${y}-04-01` : `${y - 1}-04-01`
}
const monthStart = (iso: string) => `${iso.slice(0, 7)}-01`

function presets(today: string) {
  const thisMonth = monthStart(today)
  const lastMonthEnd = addDays(thisMonth, -1)
  const fy = yearStart(today)
  return [
    { id: 'month', label: 'This month', from: thisMonth, to: today },
    { id: 'last', label: 'Last month', from: monthStart(lastMonthEnd), to: lastMonthEnd },
    { id: 'fy', label: 'This financial year', from: fy, to: today },
    { id: 'lastfy', label: 'Last financial year', from: yearStart(addDays(fy, -1)), to: addDays(fy, -1) },
  ]
}

const nice = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)

/**
 * Spreadsheets for the accountant. Pick the days once, then download what's
 * needed. Each file opens in Excel or Google Sheets. Players is a list of
 * everyone as of today, so the days don't apply to it.
 */
export function AdminExports() {
  const today = todayIso()
  const options = presets(today)
  const [preset, setPreset] = useState('month')
  const [from, setFrom] = useState(options[0].from)
  const [to, setTo] = useState(options[0].to)
  const [busy, setBusy] = useState<Kind | null>(null)
  const [errors, setErrors] = useState<Partial<Record<Kind, string>>>({})
  const [done, setDone] = useState<Partial<Record<Kind, boolean>>>({})

  function pick(id: string) {
    setPreset(id)
    const p = options.find((o) => o.id === id)
    if (p) {
      setFrom(p.from)
      setTo(p.to)
    }
  }

  const rangeProblem = !from || !to
    ? 'Pick the first and the last day.'
    : to < from
      ? 'The last day can\u2019t be before the first.'
      : daysBetween(from, to) >= 366
        ? 'Pick a year or less at a time.'
        : null

  async function get(kind: Kind) {
    setErrors((e) => ({ ...e, [kind]: undefined }))
    setDone((d) => ({ ...d, [kind]: false }))
    if (kind !== 'players' && rangeProblem) {
      setErrors((e) => ({ ...e, [kind]: rangeProblem }))
      return
    }
    setBusy(kind)
    try {
      const days = from === to ? from : `${from}-to-${to}`
      if (kind === 'players') await download('/admin/exports/players', `sync-club-players-${today}.csv`)
      else await download(`/admin/exports/${kind}?from=${from}&to=${to}`, `sync-club-${kind}-${days}.csv`)
      setDone((d) => ({ ...d, [kind]: true }))
    } catch (e) {
      setErrors((x) => ({ ...x, [kind]: e instanceof ApiError ? e.message : 'Could not download. Please try again.' }))
    } finally {
      setBusy(null)
    }
  }

  const button = (kind: Kind) => (
    <button
      onClick={() => get(kind)}
      disabled={busy !== null}
      className="club-press inline-flex shrink-0 items-center gap-2 rounded-xl bg-lime px-4 py-2.5 text-sm font-semibold text-night disabled:opacity-50"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
      </svg>
      {busy === kind ? 'Getting it…' : 'Download'}
    </button>
  )

  const note = (kind: Kind) =>
    errors[kind] ? (
      <p className="mt-2 text-sm text-coral" role="alert">{errors[kind]}</p>
    ) : done[kind] ? (
      <p className="mt-2 text-sm text-lime">Downloaded. Look in your downloads folder.</p>
    ) : null

  return (
    <main className="mx-auto max-w-4xl px-5 pt-6 pb-16 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Downloads</h1>
      <p className="mt-1 text-sm text-mist/55">Spreadsheets for your accountant. They open in Excel or Google Sheets.</p>

      <section className="mt-6 rounded-3xl border border-white/10 bg-[#120c25] p-5">
        <p className="font-display font-bold">Which days</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[...options, { id: 'custom', label: 'Pick dates' }].map((o) => (
            <button
              key={o.id}
              onClick={() => pick(o.id)}
              aria-pressed={preset === o.id}
              className={`club-press rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
                preset === o.id ? 'border-lime bg-lime/15 text-lime' : 'border-white/12 text-mist/70 hover:text-cream'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
        {preset === 'custom' ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-md">
            <label className="block">
              <span className="text-sm font-semibold text-mist/70">From</span>
              <input type="date" className="club-field mt-2 w-full" value={from} max={today} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-mist/70">Until</span>
              <input type="date" className="club-field mt-2 w-full" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
        ) : null}
        {rangeProblem ? (
          <p className="mt-3 text-sm text-coral">{rangeProblem}</p>
        ) : (
          <p className="mt-3 text-sm text-mist/60">
            {from === to ? nice(from) : `${nice(from)} to ${nice(to)}`}, both days included.
          </p>
        )}
      </section>

      <ul className="mt-6 space-y-3">
        {SHEETS.map((s) => (
          <li key={s.kind} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-start gap-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-cream">{s.title}</p>
                <p className="mt-1 text-sm text-mist/60">{s.about}</p>
              </div>
              {button(s.kind)}
            </div>
            {note(s.kind)}
          </li>
        ))}
        <li className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-cream">Players</p>
              <p className="mt-1 text-sm text-mist/60">
                Everyone signed up: phone, email, when they joined, games played and the Dinks they have now. This one is as of today, so the days above don&rsquo;t apply.
              </p>
            </div>
            {button('players')}
          </div>
          {note('players')}
        </li>
      </ul>

      <p className="mt-6 text-sm text-mist/50">
        These files have players&rsquo; phone numbers, so keep them somewhere safe. Each download shows up in Activity with who took it.
      </p>
    </main>
  )
}
