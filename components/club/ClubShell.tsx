'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type Chips, type Me } from '@/lib/club/api'
import { useAuth } from '@/lib/club/auth'
import { ICONS, NAV, groupsFor, isCurrent, type NavItem } from '@/components/club/nav'
import { CountUp } from '@/components/club/motion'
import { DinkyDirector } from '@/components/dinky/DinkyDirector'
import { DinkyMascot } from '@/components/dinky/DinkyMascot'
import { DinksWatcher } from '@/components/dinky/DinksWatcher'

function Glyph({ name, className = 'size-5' }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  )
}

function SideLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const on = isCurrent(pathname, item.href)
  return (
    <Link
      href={item.href}
      aria-current={on ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.93rem] font-semibold transition-colors ${
        on ? 'bg-lime text-night' : 'text-mist/75 hover:bg-white/[0.06] hover:text-cream'
      }`}
    >
      <Glyph name={item.icon} />
      {item.label}
      {item.badge && (
        <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${on ? 'bg-night/15 text-night' : 'bg-lime/15 text-lime'}`}>
          {item.badge}
        </span>
      )}
    </Link>
  )
}

function ChipsPill() {
  const chips = useQuery({ queryKey: ['chips'], queryFn: () => api<Chips>('/me/chips') })
  return (
    <Link href="/club" className="flex items-center gap-1.5 rounded-full border border-lime/30 bg-lime/10 px-3 py-1 text-sm font-semibold text-lime">
      <span aria-hidden>🪙</span>
      <span className="tabular-nums">{chips.data ? <CountUp value={chips.data.balance} /> : '…'}</span>
      <span className="sr-only">Dinks</span>
    </Link>
  )
}

/**
 * The frame around every club page. Desktop: a sidebar grouped into play,
 * front desk and admin. Phone: a slim top bar, bottom tabs for the four
 * things players use most, and a "More" sheet for everything else.
 */
export function ClubShell({ me, children }: { me: Me; children: ReactNode }) {
  const pathname = usePathname()
  const { signOut } = useAuth()
  const [more, setMore] = useState(false)
  const groups = groupsFor(me.role)
  const play = NAV[0].items
  const section = groups.slice(1).find((g) => g.items.some((i) => isCurrent(pathname, i.href)))
  // Home, the Store and the café (where he's the waiter) have their own Dinky,
  // so the shell's steps aside there.
  const dinkyInPage = ['/club', '/club/store', '/club/cafe'].some((p) => isCurrent(pathname, p))

  useEffect(() => setMore(false), [pathname])

  return (
    <div className="site-root grain min-h-svh">
      <DinkyDirector />
      <DinksWatcher userId={me.id} />
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/8 bg-ink/70 px-4 py-5 backdrop-blur-xl lg:flex">
        <Link href="/club" className="flex items-center gap-3 px-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo.png" alt="" className="size-10 rounded-full" />
          <span className="font-display text-lg font-bold tracking-tight">
            Sync <span className="text-lime">Club</span>
          </span>
        </Link>
        <nav aria-label="Club" className="mt-8 flex-1 space-y-6 overflow-y-auto">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-mist/40">{g.title}</p>
              <div className="mt-2 space-y-1">
                {g.items.map((item) => <SideLink key={item.href} item={item} pathname={pathname} />)}
              </div>
            </div>
          ))}
        </nav>
        {!dinkyInPage && (
          <div className="pointer-events-none mx-auto mt-2 w-20" aria-hidden="true">
            <DinkyMascot />
          </div>
        )}
        <div className="mt-4 space-y-3 border-t border-white/8 pt-4">
          <div className="flex items-center justify-between px-2">
            <div className="min-w-0">
              <Link href="/club/profile" className="block truncate font-semibold hover:text-lime" title="Your details">{me.name ?? 'Player'}</Link>
              <p className="text-xs text-mist/50">{me.role === 'PLAYER' ? 'Member' : me.role === 'STAFF' ? 'Staff' : 'Admin'}</p>
            </div>
            <ChipsPill />
          </div>
          <div className="flex gap-2">
            <Link href="/" className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 py-2 text-sm text-mist/70 hover:text-cream">
              <Glyph name="globe" className="size-4" /> Website
            </Link>
            <button onClick={signOut} className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 py-2 text-sm text-mist/70 hover:text-cream">
              <Glyph name="out" className="size-4" /> Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Phone top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/8 bg-night/85 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Link href="/club" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo.png" alt="" className="size-8 rounded-full" />
          <span className="font-display font-bold">Sync <span className="text-lime">Club</span></span>
        </Link>
        <div className="flex items-center gap-2">
          {!dinkyInPage && (
            <div className="pointer-events-none -my-2 w-9" aria-hidden="true">
              <DinkyMascot tagBelow />
            </div>
          )}
          <ChipsPill />
        </div>
      </header>

      <div className="lg:pl-64">
        {/* Staff and admin sections get a quick switcher on phones */}
        {section && (
          <nav aria-label={section.title} className="flex gap-2 overflow-x-auto px-4 pt-4 lg:hidden">
            {section.items.map((i) => (
              <Link key={i.href} href={i.href}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold ${isCurrent(pathname, i.href) ? 'bg-cream text-night' : 'bg-white/5 text-mist/70'}`}>
                {i.label}
              </Link>
            ))}
          </nav>
        )}
        {/* Each page rises in as you move around */}
        <div key={pathname} className="club-page pb-28 lg:pb-12">{children}</div>
      </div>

      {/* Phone bottom tabs */}
      <nav aria-label="Club" className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-night/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden">
        <div className="mx-auto flex max-w-xl">
          {play.map((item) => {
            const on = isCurrent(pathname, item.href)
            return (
              <Link key={item.href} href={item.href} aria-current={on ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${on ? 'text-lime' : 'text-mist/50'}`}>
                <Glyph name={item.icon} className="size-6" />
                {item.label === 'Book a court' ? 'Book' : item.label}
              </Link>
            )
          })}
          <button onClick={() => setMore(true)} aria-expanded={more}
            className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${section ? 'text-lime' : 'text-mist/50'}`}>
            <Glyph name="more" className="size-6" />
            More
          </button>
        </div>
      </nav>

      {more && (
        <div className="fixed inset-0 z-40 flex items-end bg-night/70 backdrop-blur-sm lg:hidden" onClick={() => setMore(false)}>
          <div role="dialog" aria-modal="true" aria-label="More" onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl border-t border-white/10 bg-ink p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between">
              <p className="font-display text-lg font-bold">{me.name ?? 'Player'}</p>
              <Link href="/club/profile" className="text-sm text-lilac">Your details</Link>
            </div>
            {groups.slice(1).map((g) => (
              <div key={g.title} className="mt-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-mist/40">{g.title}</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {g.items.map((i) => (
                    <Link key={i.href} href={i.href} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-3 text-sm font-semibold">
                      <Glyph name={i.icon} className="size-4 text-lilac" /> {i.label}
                      {i.badge && <span className="ml-auto rounded-full bg-lime/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-lime">{i.badge}</span>}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Link href="/" className="flex items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-sm">
                <Glyph name="globe" className="size-4" /> Website
              </Link>
              <button onClick={signOut} className="flex items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-sm">
                <Glyph name="out" className="size-4" /> Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
