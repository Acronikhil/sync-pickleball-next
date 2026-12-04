'use client'

import { useMutation } from '@tanstack/react-query'
import { patch, type Me } from '@/lib/club/api'
import { useAuth } from '@/lib/club/auth'
import { poseSrc } from '@/lib/dinky/poses'
import { Ball } from '@/components/club/motion'

const COMING = [
  ['🏓', 'Sync paddles', 'Our own, in court purple'],
  ['🟢', 'Pickleballs', 'Indoor and outdoor'],
  ['👕', 'Club tees', 'Wear the sparkle'],
  ['🧢', 'Caps and bands', 'Like Dinky’s headband'],
] as const

/** Dinky practising against the wall while the store gets ready. */
function Rally() {
  return (
    <div className="relative mx-auto h-56 w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-plum/60 to-ink" aria-hidden="true">
      {/* court floor, net and practice wall */}
      <div className="absolute inset-x-0 bottom-0 h-10 bg-court/40" />
      <div className="absolute inset-x-6 bottom-10 h-px bg-white/25" />
      <div className="absolute bottom-10 left-1/2 h-14 w-1 -translate-x-1/2 rounded-full bg-white/40" />
      <div className="absolute bottom-[94px] left-1/2 h-0.5 w-16 -translate-x-1/2 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.5)_0_3px,transparent_3px_6px)]" />
      <div className="absolute bottom-10 right-4 top-6 w-3 rounded-full bg-lilac/50" />
      {/* Dinky */}
      <div className="absolute bottom-6 left-[6%] w-24 sm:w-28">
        {/* Mirrored so his paddle faces the wall. He swings each time the ball comes back. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={poseSrc('paddle')} alt="" draggable={false} className="rally-dinky w-full" />
      </div>
      {/* the ball and its shadow */}
      <div className="absolute bottom-24 left-[28%]" style={{ ['--rally-reach' as string]: 'min(52vw, 290px)' }}>
        <div className="rally-ball-x">
          <div className="rally-ball-y">
            <Ball className="size-5" />
          </div>
        </div>
      </div>
      <div className="rally-shadow absolute bottom-9 left-[28%] h-1.5 w-5 rounded-full bg-black/40 blur-[1px]" style={{ ['--rally-reach' as string]: 'min(52vw, 290px)' }} />
    </div>
  )
}

/** The Sync store isn't open yet: a peek at what's coming, and a way to hear first. */
export function Store() {
  const { me, setMe } = useAuth()
  const notify = useMutation({
    mutationFn: () => patch<Me>('/me', { marketingConsent: true }),
    onSuccess: setMe,
  })
  const onList = me?.marketingConsent

  return (
    <main className="mx-auto max-w-3xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="club-rise text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-lime/15 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-lime">
          <span className="size-1.5 animate-pulse rounded-full bg-lime" /> Coming soon
        </span>
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          The Sync Store is <span className="font-serif text-4xl font-normal italic text-lilac sm:text-5xl">warming up</span>
        </h1>
        <p className="mx-auto mt-3 max-w-md text-mist/70">
          Dinky is testing every paddle personally. Gear you can buy with Dinks is on its way.
        </p>
      </div>

      <div className="mt-8">
        <Rally />
      </div>

      <p className="mt-6 text-center font-display text-xl font-bold">
        Stay in <span className="text-lime">Sync</span>
      </p>
      <div className="mt-3 text-center">
        {onList ? (
          <p className="text-sm text-lime">You&apos;re on the list. We&apos;ll tell you the moment it opens. 🐧</p>
        ) : (
          <button
            onClick={() => notify.mutate()}
            disabled={notify.isPending}
            className="club-press rounded-xl bg-lime px-6 py-3 font-semibold text-night transition hover:-translate-y-0.5 disabled:opacity-50"
          >
            {notify.isPending ? 'Adding you…' : 'Tell me when it opens'}
          </button>
        )}
        {notify.error && <p role="alert" className="mt-2 text-sm text-coral">Could not add you. Please try again.</p>}
      </div>

      <ul className="club-stagger mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {COMING.map(([icon, name, note]) => (
          <li key={name} className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-center">
            <span className="absolute right-2 top-2 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-mist/60">Soon</span>
            <p className="text-3xl" aria-hidden="true">{icon}</p>
            <p className="mt-2 font-semibold">{name}</p>
            <p className="text-xs text-mist/55">{note}</p>
          </li>
        ))}
      </ul>
    </main>
  )
}
