'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type Chips, type Me } from '@/lib/club/api'
import { useAuth } from '@/lib/club/auth'
import { ADMIN_TABS, ICONS, NAV, adminGroups, groupsFor, homeFor, isCurrent, type NavGroup, type NavItem } from '@/components/club/nav'
import { CountUp } from '@/components/club/motion'
import { DinkyDirector } from '@/components/dinky/DinkyDirector'
import { DinkyMascot } from '@/components/dinky/DinkyMascot'
import { DinksWatcher } from '@/components/dinky/DinksWatcher'
import { refreshPush, registerServiceWorker } from '@/lib/club/app'

function Glyph({ name, className = 'size-5' }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  )
}

function SideLink({ item, pathname, slim }: { item: NavItem; pathname: string; slim: boolean }) {
  const on = isCurrent(pathname, item.href)
  // The website editor lives outside the club app, so it's a plain link.
  const Tag = item.external ? 'a' : Link
  return (
    <Tag
      href={item.href}
      {...(item.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      aria-current={on ? 'page' : undefined}
      title={slim ? item.label : undefined}
      className={`relative flex items-center gap-3 rounded-xl py-2.5 text-[0.93rem] font-semibold transition-colors ${slim ? 'justify-center px-0' : 'px-3'} ${
        on ? 'bg-lime text-night' : 'text-mist/75 hover:bg-white/[0.06] hover:text-cream'
      }`}
    >
      <Glyph name={item.icon} />
      <span className={slim ? 'sr-only' : ''}>{item.label}</span>
      {item.badge && !slim && (
        <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${on ? 'bg-night/15 text-night' : 'bg-lime/15 text-lime'}`}>
          {item.badge}
        </span>
      )}
      {item.badge && slim && <span className="absolute right-2 top-2 size-1.5 rounded-full bg-lime" aria-hidden />}
    </Tag>
  )
}

/** A page in the phone's More sheet. The one you're on is lit. */
function SheetLink({ item: i, pathname }: { item: NavItem; pathname: string }) {
  const Tag = i.external ? 'a' : Link
  const on = isCurrent(pathname, i.href)
  return (
    <Tag href={i.href} aria-current={on ? 'page' : undefined}
      {...(i.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={`flex min-w-0 items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold ${on ? 'bg-lime text-night' : 'bg-white/5 text-cream active:bg-white/10'}`}>
      <Glyph name={i.icon} className={`size-4 shrink-0 ${on ? '' : 'text-lilac'}`} />
      <span className="truncate">{i.label}</span>
      {i.badge && <span className="ml-auto rounded-full bg-lime/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-lime">{i.badge}</span>}
    </Tag>
  )
}

/**
 * The pages of the section you're in, as tabs across the top on phones. The
 * one you're on scrolls into view, and the edges fade when there's more to
 * swipe to.
 */
function SectionTabs({ section, pathname }: { section: NavGroup; pathname: string }) {
  const ref = useRef<HTMLElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  // The lime highlight behind the current tab, moved (not redrawn) when the page changes.
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null)
  const [pressed, setPressed] = useState<string | null>(null)
  const measure = () => {
    const el = ref.current
    if (!el) return
    setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
  }
  useEffect(() => {
    const el = ref.current
    const on = el?.querySelector<HTMLElement>('[aria-current="page"]')
    setPressed(null)
    if (el && on) {
      setPill({ x: on.offsetLeft, w: on.offsetWidth })
      el.scrollTo({ left: Math.max(0, on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2), behavior: 'smooth' })
    }
    measure()
  }, [pathname])
  const mask = `linear-gradient(to right, ${edges.left ? 'transparent' : '#000'} 0, #000 28px, #000 calc(100% - 28px), ${edges.right ? 'transparent' : '#000'} 100%)`
  return (
    <nav ref={ref} aria-label={section.title} onScroll={measure}
      className="club-scroll-x relative flex gap-2 overflow-x-auto px-4 pb-1 pt-4 lg:hidden"
      style={{ maskImage: mask, WebkitMaskImage: mask }}>
      {pill && (
        <span aria-hidden className="club-tab-pill pointer-events-none absolute bottom-1 top-4 rounded-full bg-lime"
          style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} />
      )}
      {section.items.map((i) => {
        const Tag = i.external ? 'a' : Link
        const on = isCurrent(pathname, i.href)
        const going = pressed === i.href && !on
        return (
          <Tag key={i.href} href={i.href} aria-current={on ? 'page' : undefined}
            onClick={(e: React.MouseEvent<HTMLElement>) => {
              // Move the highlight straight away, before the next page has loaded.
              const t = e.currentTarget
              setPressed(i.href)
              setPill({ x: t.offsetLeft, w: t.offsetWidth })
            }}
            className={`club-tab relative z-[1] shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200 ${
              on || going ? 'text-night' : 'bg-white/[0.06] text-mist/75 hover:text-cream'
            }`}>
            {i.label}
          </Tag>
        )
      })}
    </nav>
  )
}

/** Remembers on this device whether an admin has the member pages open in the sidebar. */
function useMemberPages() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    setOpen(localStorage.getItem('club-member-pages') === 'open')
  }, [])
  const toggle = () =>
    setOpen((was) => {
      localStorage.setItem('club-member-pages', was ? 'closed' : 'open')
      return !was
    })
  return [open, toggle] as const
}

function SideGroup({ g, pathname, slim }: { g: NavGroup; pathname: string; slim: boolean }) {
  return (
    <div>
      {slim ? (
        <div className="mx-2 border-t border-white/10" aria-hidden />
      ) : (
        <p className="px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-mist/40">{g.title}</p>
      )}
      <div className="mt-2 space-y-1">
        {g.items.map((item) => <SideLink key={item.href} item={item} pathname={pathname} slim={slim} />)}
      </div>
    </div>
  )
}

/** Remembers on this device whether the desktop sidebar is slim (icons only). */
function useSlimSidebar() {
  const [slim, setSlim] = useState(false)
  useEffect(() => {
    setSlim(localStorage.getItem('club-sidebar') === 'slim')
  }, [])
  const toggle = () =>
    setSlim((was) => {
      localStorage.setItem('club-sidebar', was ? 'full' : 'slim')
      return !was
    })
  return [slim, toggle] as const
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
  const [slim, toggleSlim] = useSlimSidebar()
  const admin = me.role === 'ADMIN'
  // Admins and staff see their own screens; the member pages are folded away for them.
  const team = me.role !== 'PLAYER'
  const groups = groupsFor(me.role, me.areas ?? [])
  const { mine, member } = admin ? adminGroups() : { mine: groups.filter((g) => !g.player), member: groups.filter((g) => g.player) }
  const [memberOpen, toggleMember] = useMemberPages()
  const onMemberPage = member.some((g) => g.items.some((i) => isCurrent(pathname, i.href)))
  const showMember = memberOpen || onMemberPage
  // Phone tabs: the admin's most used pages, a staff member's own screens, or Play for members.
  const tabs = admin ? ADMIN_TABS : team ? mine.flatMap((g) => g.items).slice(0, 4) : NAV[0].items.slice(0, 4)
  const home = team && !admin ? tabs[0]?.href ?? '/club' : homeFor(me.role)
  // A quick switcher on phones for the section you're in (players have Play in the bottom tabs).
  const section = groups.find((g) => (team || g.title !== 'Play') && g.items.some((i) => isCurrent(pathname, i.href)))
  // Play is in the bottom tabs, so the sheet has everything else.
  // Members: whatever of Play didn't fit in the tabs, then the rest.
  const sheetGroups = team ? [...mine, ...member]
    : [{ ...NAV[0], items: NAV[0].items.slice(4) }, ...groups.filter((g) => g.title !== 'Play')].filter((g) => g.items.length > 0)
  // Home, the Store and the café (where he's the waiter) have their own Dinky,
  // so the shell's steps aside there.
  const dinkyInPage = ['/club', '/club/store', '/club/cafe'].some((p) => isCurrent(pathname, p))

  useEffect(() => setMore(false), [pathname])
  // Arrived: from now on Home is Home, even for an admin (who first lands on the dashboard).
  useEffect(() => {
    sessionStorage.setItem('club-arrived', '1')
    // The club as an app: installable, offline page, notifications.
    void registerServiceWorker().then(() => refreshPush())
  }, [])

  return (
    <div className="site-root grain min-h-svh">
      <DinkyDirector />
      <DinksWatcher userId={me.id} />
      {/* Desktop sidebar: full, or slim (icons only) to give the page more room */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-white/8 bg-ink/70 py-5 backdrop-blur-xl transition-[width] duration-200 lg:flex ${slim ? 'w-[76px] px-3' : 'w-64 px-4'}`}
      >
        <button
          type="button"
          onClick={toggleSlim}
          aria-expanded={!slim}
          aria-label={slim ? 'Show the full menu' : 'Make the menu smaller'}
          title={slim ? 'Show the full menu' : 'Make the menu smaller'}
          className="absolute -right-3.5 top-8 grid size-7 place-items-center rounded-full border border-white/15 bg-ink text-mist/70 shadow-lg shadow-black/40 transition hover:border-lime hover:text-lime"
        >
          <svg viewBox="0 0 24 24" className={`size-4 transition-transform ${slim ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
        <Link href={home} className={`flex items-center gap-3 ${slim ? 'justify-center' : 'px-2'}`} title={slim ? 'Sync Club' : undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo.png" alt="" className="size-10 shrink-0 rounded-full" />
          <span className={`font-display text-lg font-bold tracking-tight ${slim ? 'sr-only' : ''}`}>
            Sync <span className="text-lime">Club</span>
          </span>
        </Link>
        <nav aria-label="Club" className="club-scroll mt-8 flex-1 space-y-6 overflow-y-auto overflow-x-hidden">
          {team ? (
            <>
              {mine.map((g) => <SideGroup key={g.title} g={g} pathname={pathname} slim={slim} />)}
              <div>
                <button
                  type="button"
                  onClick={toggleMember}
                  aria-expanded={showMember}
                  title={slim ? (showMember ? 'Hide member pages' : 'Member pages') : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-[0.93rem] font-semibold text-mist/60 hover:bg-white/[0.06] hover:text-cream ${slim ? 'justify-center px-0' : 'px-3'}`}
                >
                  <Glyph name="people" />
                  <span className={slim ? 'sr-only' : ''}>Member pages</span>
                  {!slim && (
                    <svg viewBox="0 0 24 24" className={`ml-auto size-4 transition-transform ${showMember ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  )}
                </button>
                {showMember && (
                  <div className="mt-3 space-y-6">
                    {member.map((g) => <SideGroup key={g.title} g={g} pathname={pathname} slim={slim} />)}
                  </div>
                )}
              </div>
            </>
          ) : (
            groups.map((g) => <SideGroup key={g.title} g={g} pathname={pathname} slim={slim} />)
          )}
        </nav>
        {!dinkyInPage && !slim && (
          <div className="pointer-events-none mx-auto mt-2 w-20" aria-hidden="true">
            <DinkyMascot />
          </div>
        )}
        {slim ? (
          <div className="mt-4 flex flex-col items-center gap-2 border-t border-white/8 pt-4">
            <Link href="/club/profile" title={`${me.name ?? 'Player'}: your details`}
              className="grid size-10 place-items-center rounded-full bg-lime/15 font-display font-bold text-lime hover:bg-lime/25">
              {(me.name ?? 'P').trim().charAt(0).toUpperCase()}
            </Link>
            <Link href="/" title="Website" aria-label="Website" className="grid size-10 place-items-center rounded-xl border border-white/10 text-mist/70 hover:text-cream">
              <Glyph name="globe" className="size-4" />
            </Link>
            <button onClick={signOut} title="Sign out" aria-label="Sign out" className="grid size-10 place-items-center rounded-xl border border-white/10 text-mist/70 hover:text-cream">
              <Glyph name="out" className="size-4" />
            </button>
          </div>
        ) : (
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
        )}
      </aside>

      {/* Phone top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/8 bg-night/85 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur-xl lg:hidden">
        <Link href={home} className="flex items-center gap-2.5">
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

      <div className={`transition-[padding] duration-200 ${slim ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
        {/* Staff and admin sections get a quick switcher on phones */}
        {section && section.items.length > 1 && <SectionTabs section={section} pathname={pathname} />}
        {/* Each page rises in as you move around */}
        <div key={pathname} className="club-page pb-28 lg:pb-12">{children}</div>
      </div>

      {/* Phone bottom tabs */}
      <nav aria-label="Club" className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-night/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden">
        <div className="mx-auto flex max-w-xl">
          {tabs.map((item) => {
            const on = isCurrent(pathname, item.href)
            return (
              <Link key={item.href} href={item.href} aria-current={on ? 'page' : undefined}
                className={`club-tab flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-semibold ${on ? 'text-lime' : 'text-mist/50'}`}>
                <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors duration-300 ${on ? 'bg-lime/15' : ''}`}>
                  <Glyph name={item.icon} className="size-6" />
                </span>
                {item.label === 'Book a court' ? 'Book' : item.label}
              </Link>
            )
          })}
          <button onClick={() => setMore(true)} aria-expanded={more}
            className={`club-tab flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-semibold ${section && !tabs.some((t) => isCurrent(pathname, t.href)) ? 'text-lime' : 'text-mist/50'}`}>
            <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors duration-300 ${section && !tabs.some((t) => isCurrent(pathname, t.href)) ? 'bg-lime/15' : ''}`}>
              <Glyph name="more" className="size-6" />
            </span>
            More
          </button>
        </div>
      </nav>

      {more && (
        <div className="club-fade-in fixed inset-0 z-40 flex items-end bg-night/70 backdrop-blur-sm lg:hidden" onClick={() => setMore(false)}>
          <div role="dialog" aria-modal="true" aria-label="More" onClick={(e) => e.stopPropagation()}
            className="club-sheet-up club-scroll flex max-h-[85svh] w-full flex-col overflow-y-auto overscroll-contain rounded-t-3xl border-t border-white/10 bg-ink px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <div className="sticky top-0 z-10 -mx-5 bg-ink px-5 pb-2 pt-3">
              <div className="mx-auto h-1 w-10 rounded-full bg-white/20" aria-hidden />
              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-bold">{me.name ?? 'Player'}</p>
                  <Link href="/club/profile" className="text-sm text-lilac">Your details</Link>
                </div>
                <button type="button" onClick={() => setMore(false)} aria-label="Close"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-white/5 text-mist/70 hover:text-cream">
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              </div>
            </div>
            {(team ? mine : sheetGroups).map((g) => (
              <div key={g.title} className="mt-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-mist/40">{g.title}</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {g.items.map((i) => <SheetLink key={i.href} item={i} pathname={pathname} />)}
                </div>
              </div>
            ))}
            {team && (
              <div className="mt-4">
                <button type="button" onClick={toggleMember} aria-expanded={showMember}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 px-3 py-3 text-sm font-semibold text-mist/75">
                  <span className="flex items-center gap-2"><Glyph name="people" className="size-4 text-lilac" /> Member pages</span>
                  <svg viewBox="0 0 24 24" className={`size-4 transition-transform ${showMember ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={2} aria-hidden><path d="M6 9l6 6 6-6" /></svg>
                </button>
                {showMember && member.map((g) => (
                  <div key={g.title} className="mt-3">
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-mist/40">{g.title}</p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {g.items.map((i) => <SheetLink key={i.href} item={i} pathname={pathname} />)}
                    </div>
                  </div>
                ))}
              </div>
            )}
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
