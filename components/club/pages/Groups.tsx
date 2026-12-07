'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { ApiError, api, post, type GroupKind, type GroupPackage } from '@/lib/club/api'
import { DinkyFigure } from '@/components/dinky/DinkyFigure'
import { rupees, todayIso } from '@/lib/club/time'

const KIND_NAMES: Record<GroupKind, string> = { CORPORATE: 'Team outing', PARTY: 'Party', OTHER: 'Something else' }
const TIMES = [['MORNING', 'Morning'], ['AFTERNOON', 'Afternoon'], ['EVENING', 'Evening'], ['FLEXIBLE', "We're flexible"]] as const

const WHY = [
  ['🏓', 'Courts for everyone', 'Book one court or all of them, for an hour or the whole evening.'],
  ['🧑‍🏫', 'A coach on court', "Never played? A coach gets the whole group rallying in minutes."],
  ['☕', 'Food and drinks', 'Our café looks after snacks, meals and drinks, served courtside.'],
  ['🏆', 'A friendly tournament', 'We can run a mini tournament with a podium, perfect for team spirit.'],
]

/**
 * Team outings and parties at Sync: packages, why it works for groups, and an
 * enquiry form. Open to everyone, no account needed. The team calls back.
 */
export function Groups() {
  const packages = useQuery({ queryKey: ['group-packages'], queryFn: () => api<GroupPackage[]>('/public/group-packages') })
  const [packageId, setPackageId] = useState<string | null>(null)
  const [kind, setKind] = useState<GroupKind>('CORPORATE')
  const [f, setF] = useState({ name: '', company: '', phone: '', email: '', people: '', date: '', time: 'FLEXIBLE', notes: '', website: '' })
  const [error, setError] = useState<string | null>(null)
  const send = useMutation({
    mutationFn: () => post('/public/group-enquiries', {
      packageId, kind, name: f.name, company: f.company, phone: f.phone, email: f.email, people: Number(f.people),
      date: f.date || null, time: f.time, notes: f.notes, website: f.website,
    }),
    onError: (e) => setError(e instanceof ApiError ? e.message : 'That didn’t go through. Please try again or call us.'),
  })

  function choose(p: GroupPackage) {
    setPackageId(p.id)
    setKind(p.kind)
    document.getElementById('enquire')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!f.name.trim()) return setError('Please tell us your name.')
    if (f.phone.replace(/\D/g, '').length < 10) return setError('Please give a 10 digit mobile number so we can call you back.')
    if (!(Number(f.people) >= 1)) return setError('How many people are coming?')
    send.mutate()
  }

  const chosen = packages.data?.find((p) => p.id === packageId)

  return (
    <main className="mx-auto max-w-6xl px-5 pb-20 pt-6 lg:px-10 lg:pt-10">
      <div className="flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo.png" alt="" className="size-9 rounded-full" />
          <span className="font-display font-bold">Sync <span className="text-lime">Pickleball</span></span>
        </Link>
        <Link href="/club" className="text-sm text-mist/60 hover:text-cream">Sync Club →</Link>
      </div>

      <section className="relative mt-6 overflow-hidden rounded-3xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/venue/courts-night.webp" alt="Sync's courts lit up at night" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-night via-night/85 to-night/30" />
        <div className="relative max-w-2xl p-7 lg:p-12">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-lime">Teams and parties</p>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight lg:text-5xl">Your team night or party, on court.</h1>
          <p className="mt-4 text-mist/80 lg:text-lg">
            Pickleball is the easiest sport to pick up and the hardest to put down. Bring your office team, your friends or the birthday crowd. We handle the courts, the coaching and the food.
          </p>
          <a href="#enquire" className="club-press mt-6 inline-block rounded-full bg-lime px-6 py-3 font-bold text-night">Plan your event</a>
        </div>
      </section>

      <section className="club-stagger mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {WHY.map(([icon, title, text]) => (
          <div key={title} className="club-rise rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-2xl" aria-hidden>{icon}</p>
            <p className="mt-2 font-display font-bold">{title}</p>
            <p className="mt-1 text-sm text-mist/65">{text}</p>
          </div>
        ))}
      </section>

      {packages.data && packages.data.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold">Packages</h2>
          <p className="mt-1 text-sm text-mist/60">A starting point. We tailor every event to your group.</p>
          <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {packages.data.map((p) => (
              <li key={p.id} className={`flex flex-col rounded-3xl border p-6 ${packageId === p.id ? 'border-lime bg-lime/[0.06]' : 'border-white/10 bg-white/[0.03]'}`}>
                <span className="self-start rounded-full bg-lilac/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-lilac">{KIND_NAMES[p.kind]}</span>
                <p className="mt-3 font-display text-xl font-bold">{p.name}</p>
                {p.description && <p className="mt-1 text-sm text-mist/70">{p.description}</p>}
                {p.includes.length > 0 && (
                  <ul className="mt-4 space-y-1.5 text-sm">
                    {p.includes.map((i) => <li key={i} className="flex gap-2"><span className="text-lime">✓</span><span className="text-mist/80">{i}</span></li>)}
                  </ul>
                )}
                <div className="mt-auto pt-5">
                  <p className="text-sm text-mist/60">{p.minPeople} to {p.maxPeople} people</p>
                  {p.priceFrom && (
                    <p className="font-display text-2xl font-extrabold">
                      From {rupees(p.priceFrom)} <span className="text-sm font-semibold text-mist/60">{p.priceUnit === 'PERSON' ? 'a person' : 'for the group'}</span>
                    </p>
                  )}
                  <button type="button" onClick={() => choose(p)} className="club-press mt-4 w-full rounded-xl bg-lime py-2.5 font-semibold text-night">
                    {packageId === p.id ? 'Chosen ✓' : 'Ask about this'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="enquire" className="mt-12 scroll-mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-10">
        <div>
          <h2 className="font-display text-2xl font-bold">Tell us about your event</h2>
          <p className="mt-2 text-mist/70">We&apos;ll call you back, usually the same day, with ideas and a price.</p>
          <div className="mt-6 hidden w-40 lg:block"><DinkyFigure pose="wave" className="block w-full" /></div>
        </div>

        {send.isSuccess ? (
          <div className="club-rise mt-6 rounded-3xl border border-lime/40 bg-lime/[0.07] p-6 lg:mt-0">
            <p className="font-display text-2xl font-bold">Thank you, {f.name.split(' ')[0]}!</p>
            <p className="mt-2 text-mist/75">We&apos;ve got your enquiry and will call you on {f.phone} soon. Can&apos;t wait to have you all on court.</p>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-3xl border border-white/10 bg-[#120c25] p-5 lg:mt-0 lg:p-6">
            {chosen && (
              <p className="rounded-xl bg-lime/10 px-3 py-2 text-sm text-lime">
                {chosen.name} <button type="button" onClick={() => setPackageId(null)} className="ml-2 text-xs text-mist/60 underline">Not sure yet</button>
              </p>
            )}
            {!chosen && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="What is it">
                {(Object.keys(KIND_NAMES) as GroupKind[]).map((k) => (
                  <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
                    className={`rounded-full px-4 py-2 text-sm font-semibold ${kind === k ? 'bg-lime text-night' : 'bg-white/[0.06] text-mist/70'}`}>
                    {KIND_NAMES[k]}
                  </button>
                ))}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="club-field w-full" placeholder="Your name" maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Your name" />
              <input className="club-field w-full" placeholder="Company (optional)" maxLength={120} value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} aria-label="Company" />
              <input className="club-field w-full" inputMode="tel" placeholder="Mobile number" maxLength={16} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} aria-label="Mobile number" />
              <input className="club-field w-full" type="email" inputMode="email" placeholder="Email (optional)" maxLength={160} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-label="Email" />
              <input className="club-field w-full" inputMode="numeric" placeholder="How many people" value={f.people} onChange={(e) => setF({ ...f, people: e.target.value.replace(/\D/g, '').slice(0, 3) })} aria-label="How many people" />
              <input className="club-field w-full" type="date" min={todayIso()} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} aria-label="Preferred date" />
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Time of day">
              {TIMES.map(([v, label]) => (
                <button key={v} type="button" aria-pressed={f.time === v} onClick={() => setF({ ...f, time: v })}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${f.time === v ? 'bg-lilac text-night' : 'bg-white/[0.06] text-mist/70'}`}>
                  {label}
                </button>
              ))}
            </div>
            <textarea className="club-field w-full" rows={3} maxLength={1000} placeholder="Anything else? The occasion, food, a mini tournament…" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} aria-label="Anything else" />
            {/* Left empty by people; bots fill it in. */}
            <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} name="website" />
            {error && <p className="text-sm text-coral" role="alert">{error}</p>}
            <button disabled={send.isPending} className="club-press w-full rounded-xl bg-lime py-3 font-semibold text-night disabled:opacity-50">
              {send.isPending ? 'Sending…' : 'Send enquiry'}
            </button>
          </form>
        )}
      </section>
    </main>
  )
}
