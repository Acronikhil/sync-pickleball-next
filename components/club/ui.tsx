'use client'

import type { ReactNode } from 'react'

/** Every club page opens the same way: a big title, an optional line under it, and actions on the right. */
export function PageHeader({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-extrabold tracking-tight lg:text-3xl">{title}</h1>
        {note && <p className="mt-1.5 text-sm text-mist/60 lg:text-base">{note}</p>}
      </div>
      {children}
    </div>
  )
}

/** The page frame: one width and padding for every club page. */
export function Page({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return <main className={`mx-auto px-5 pt-6 lg:px-10 lg:pt-10 ${wide ? 'max-w-7xl' : 'max-w-6xl'}`}>{children}</main>
}

/** Sign-in and profile screens: a venue photo beside the form on wide screens, just the form on phones. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/venue/courts-night.webp" alt="Sync Pickleball courts lit up at night" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-night via-night/40 to-transparent" />
        <div className="absolute inset-x-12 bottom-14">
          <p className="font-display text-4xl font-extrabold leading-tight">
            Play more. <span className="font-serif text-5xl font-normal italic text-lilac">Earn more.</span>
          </p>
          <ul className="mt-6 space-y-2 text-mist/85">
            <li>🎾 Dinks on every game, from any booking app</li>
            <li>☕ Spend them on your next game or at the café</li>
            <li>🤝 Bring friends and you both earn</li>
          </ul>
        </div>
      </div>
      <main className="mx-auto flex w-full max-w-md flex-col justify-center px-6 py-12">{children}</main>
    </div>
  )
}
