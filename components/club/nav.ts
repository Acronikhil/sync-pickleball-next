/** Every page in the club area, grouped the way the sidebar shows them. */
export type Role = 'PLAYER' | 'STAFF' | 'ADMIN'

export interface NavItem {
  href: string
  label: string
  icon: keyof typeof ICONS
  /** A small tag next to the label, e.g. "Soon". */
  badge?: string
  /** A page outside the club app (the website editor): a plain link, not client-side navigation. */
  external?: boolean
  /** For staff pages: the part of the club it belongs to. Staff only see their own. */
  area?: 'DESK' | 'KITCHEN'
}

export interface NavGroup {
  title: string
  roles: Role[]
  items: NavItem[]
  /** What members use. Admins land on the dashboard and can open these when they want. */
  player?: boolean
}

export const ICONS = {
  home: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  book: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm4 8h2v2H9z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  cafe: 'M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3',
  desk: 'M4 7h16v4H4zM6 11v9M18 11v9M9 4h6v3H9z',
  kitchen: 'M6 3v8a3 3 0 0 0 6 0V3M9 3v18M17 3c-1.7 1.3-2.5 3.3-2.5 6v3H18V3zM18 12v9',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  people: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 19v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  cup: 'M5 8h12l-1.5 12h-9zM8 4l1 4M14 4l-1 4',
  court: 'M3 5h18v14H3zM12 5v14M3 12h18',
  menu: 'M4 6h16M4 12h16M4 18h10',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11',
  bag: 'M6 8h12l-1 12H7zM9 8V6a3 3 0 0 1 6 0v2',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z',
  wallet: 'M4 7h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 7l11-3v3M16 13.5h.01',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2zM16 16h2v2h-2z',
  ticket: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM14 5v12',
  whistle: 'M3 12a5 5 0 0 0 9.6 2H21V9h-8.4A5 5 0 0 0 3 12zM14 9V6h3M8 12h.01',
  badge: 'M8 4h8v3H8zM6 7h12a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM12 11.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8.5 18c.6-1.2 2-2 3.5-2s2.9.8 3.5 2',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  handshake: 'M8 12l3 3a2 2 0 0 0 3 0l5-5M2 11l4-4 5 2 3-2 4 1 4 4M6 15l2 2M9 18l1 1',
  ladder: 'M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10',
  party: 'M4 20l4-12 8 8zM8 8l8 8M14 4l1 2M19 5l-2 1M20 10l-2 0M12 3v2',
  gift: 'M4 11h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM3 7h18v4H3zM12 7v14M12 7c-1.5-3-5-3.5-5-1s3 1 5 1zM12 7c1.5-3 5-3.5 5-1s-3 1-5 1z',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6v4H9z',
} as const

export const NAV: NavGroup[] = [
  {
    title: 'Play',
    roles: ['PLAYER', 'STAFF', 'ADMIN'],
    player: true,
    items: [
      { href: '/club', label: 'Home', icon: 'home' },
      { href: '/club/book', label: 'Book a court', icon: 'book' },
      { href: '/club/games', label: 'My games', icon: 'list' },
      { href: '/club/cafe', label: 'Café', icon: 'cafe' },
      { href: '/club/packs', label: 'Game packs', icon: 'ticket' },
    ],
  },
  {
    title: 'Compete',
    roles: ['PLAYER', 'STAFF', 'ADMIN'],
    player: true,
    items: [
      { href: '/club/open-games', label: 'Open games', icon: 'handshake' },
      { href: '/club/leagues', label: 'Leagues and ladders', icon: 'ladder' },
      { href: '/club/groups', label: 'Teams and parties', icon: 'party' },
      { href: '/club/events', label: 'Events', icon: 'flag' },
      { href: '/club/coaching', label: 'Coaching', icon: 'whistle' },
      { href: '/club/leaderboard', label: 'Leaderboard', icon: 'trophy' },
    ],
  },
  {
    title: 'Shop',
    roles: ['PLAYER', 'STAFF', 'ADMIN'],
    player: true,
    items: [
      { href: '/club/gifts', label: 'Gift cards', icon: 'gift' },
      { href: '/club/store', label: 'Store', icon: 'bag', badge: 'Soon' },
    ],
  },
  {
    title: 'Front desk',
    roles: ['STAFF', 'ADMIN'],
    items: [
      { href: '/club/desk', label: 'Courts today', icon: 'desk', area: 'DESK' },
      { href: '/club/desk/kitchen', label: 'Kitchen', icon: 'kitchen', area: 'KITCHEN' },
      { href: '/club/desk/events', label: 'Event desk', icon: 'flag', area: 'DESK' },
      { href: '/club/desk/packs', label: 'Packs', icon: 'ticket', area: 'DESK' },
      { href: '/club/desk/gifts', label: 'Gift cards', icon: 'gift', area: 'DESK' },
    ],
  },
  {
    title: 'Admin',
    roles: ['ADMIN'],
    items: [
      { href: '/club/admin', label: 'Overview', icon: 'chart' },
      { href: '/club/admin/expenses', label: 'Expenses', icon: 'wallet' },
      { href: '/club/admin/exports', label: 'Downloads', icon: 'download' },
      { href: '/club/admin/challenges', label: 'Challenges', icon: 'target' },
      { href: '/club/admin/leagues', label: 'Leagues and ladders', icon: 'ladder' },
      { href: '/club/admin/offers', label: 'Happy hours', icon: 'sun' },
      { href: '/club/admin/packs', label: 'Packs and coaching', icon: 'ticket' },
      { href: '/club/admin/groups', label: 'Group bookings', icon: 'party' },
      { href: '/club/admin/campaigns', label: 'Email members', icon: 'mail' },
      { href: '/club/admin/players', label: 'Players', icon: 'people' },
      { href: '/club/admin/feedback', label: 'Feedback', icon: 'star' },
      { href: '/club/admin/team', label: 'Team', icon: 'badge' },
      { href: '/club/admin/traffic', label: 'Website traffic', icon: 'globe' },
      { href: '/club/admin/cafe-insights', label: 'Café insights', icon: 'cup' },
      { href: '/club/admin/courts', label: 'Courts and prices', icon: 'court' },
      { href: '/club/admin/menu', label: 'Café menu', icon: 'menu' },
      { href: '/club/admin/qr', label: 'Table QR codes', icon: 'qr' },
      { href: '/club/admin/activity', label: 'Activity', icon: 'clock' },
      { href: process.env.NEXT_PUBLIC_EDITOR_URL || '/admin', label: 'Website editor', icon: 'edit', external: true },
    ],
  },
]

/** Matches the page exactly, ignoring the trailing slash GitHub Pages adds. */
export const isCurrent = (pathname: string, href: string) => pathname.replace(/\/$/, '') === href

/** The menu for this person: their role's groups, and for staff only the pages in their areas. */
export const groupsFor = (role: Role, areas: string[] = []) => {
  const groups = NAV.filter((g) => g.roles.includes(role))
    .map((g) => (role === 'STAFF' ? { ...g, items: g.items.filter((i) => !i.area || areas.includes(i.area)) } : g))
    // Café staff work only in the kitchen: their group is the café, not the front desk.
    .map((g) => (role === 'STAFF' && !g.player && areas.length === 1 && areas[0] === 'KITCHEN' ? { ...g, title: 'Café' } : g))
    .filter((g) => g.items.length > 0)
  // Staff see their own screens first, then the member pages.
  return role === 'STAFF' ? [...groups.filter((g) => !g.player), ...groups.filter((g) => g.player)] : groups
}

/** Where each role starts: admins on the dashboard, everyone else on the club home. */
export const homeFor = (role: Role) => (role === 'ADMIN' ? '/club/admin' : '/club')

/** The admin's own groups first (dashboard, then the desk); member pages after, folded away. */
export function adminGroups() {
  const mine = NAV.filter((g) => g.roles.includes('ADMIN') && !g.player).reverse()
  return { mine, member: NAV.filter((g) => g.player) }
}

/** Phone tabs for an admin: the pages they use most. */
export const ADMIN_TABS: NavItem[] = [
  { href: '/club/admin', label: 'Overview', icon: 'chart' },
  { href: '/club/desk', label: 'Today', icon: 'desk' },
  { href: '/club/desk/kitchen', label: 'Kitchen', icon: 'kitchen' },
  { href: '/club/admin/players', label: 'Players', icon: 'people' },
]
