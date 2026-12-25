/**
 * Talking to the Sync Club API.
 *
 * The access token lives only in memory (never localStorage, where any
 * script could read it). The refresh token is an httpOnly cookie the API
 * sets, so on a 401 we quietly ask for a new access token once and retry.
 */

// The API lives on its own address (api.syncpickleball.com in production).
const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8090/api'

let accessToken: string | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

export const getAccessToken = () => accessToken
export const API_BASE = BASE

export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

let refreshing: Promise<boolean> | null = null

/** Gets a new access token from the refresh cookie. Shared by concurrent callers. */
export function refreshSession(): Promise<boolean> {
  refreshing ??= fetch(`${BASE}/auth/refresh`, { method: 'POST', credentials: 'include' })
    .then(async (res) => {
      if (!res.ok) {
        accessToken = null
        return false
      }
      accessToken = (await res.json()).accessToken
      return true
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers)
  if (typeof init.body === 'string') headers.set('Content-Type', 'application/json')
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  const res = await fetch(`${BASE}${path}`, { ...init, headers, credentials: 'include' })

  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    if (await refreshSession()) return api<T>(path, init, false)
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new ApiError(res.status, body.error ?? 'error', body.message ?? 'Something went wrong. Please try again.')
  }
  // Some actions answer with no body at all.
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

/**
 * Downloads a file the API makes (a spreadsheet) and saves it on the device.
 * A plain link can't carry the sign-in, so it's fetched here and handed to
 * the browser as a file.
 */
export async function download(path: string, fallbackName: string, retry = true): Promise<void> {
  const headers = new Headers()
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  const res = await fetch(`${BASE}${path}`, { headers, credentials: 'include' })
  if (res.status === 401 && retry) {
    if (await refreshSession()) return download(path, fallbackName, false)
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new ApiError(res.status, body.error ?? 'error', body.message ?? 'Could not download. Please try again.')
  }
  const name = /filename="?([^";]+)"?/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? fallbackName
  const url = URL.createObjectURL(await res.blob())
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export const post = <T,>(path: string, body?: unknown) =>
  api<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) })

export const patch = <T,>(path: string, body: unknown) =>
  api<T>(path, { method: 'PATCH', body: JSON.stringify(body) })

// ---- Shapes the API returns -------------------------------------------------

export interface Me {
  id: string
  name: string | null
  phone: string | null
  email: string | null
  birthday: string | null
  birthdayLocked: boolean
  role: 'PLAYER' | 'STAFF' | 'ADMIN'
  referralCode: string
  marketingConsent: boolean
  leaderboardOptOut: boolean
  profileComplete: boolean
  /** Where staff can work: DESK, KITCHEN. Admins have both, players none. */
  areas: Area[]
}

export type Area = 'DESK' | 'KITCHEN'

export interface TeamPerson {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  role: 'STAFF' | 'ADMIN'
  areas: Area[]
  owner: boolean
  lastSeenAt: string | null
}

export interface TeamInvite {
  id: string
  email: string
  role: 'STAFF' | 'ADMIN'
  areas: Area[]
  invitedBy: string | null
  createdAt: string
}

export interface Team {
  people: TeamPerson[]
  invites: TeamInvite[]
}

// ---- Money: expenses and the business view ---------------------------------------

export type ExpenseCategory =
  | 'RENT' | 'STAFF' | 'UTILITIES' | 'CAFE_SUPPLIES' | 'EQUIPMENT' | 'MAINTENANCE' | 'MARKETING' | 'PLATFORM_FEES' | 'OTHER'

export const EXPENSE_NAMES: Record<ExpenseCategory, string> = {
  RENT: 'Rent',
  STAFF: 'Staff and salaries',
  UTILITIES: 'Electricity, water, internet',
  CAFE_SUPPLIES: 'Café supplies',
  EQUIPMENT: 'Equipment',
  MAINTENANCE: 'Maintenance and cleaning',
  MARKETING: 'Marketing',
  PLATFORM_FEES: 'District, Hudle and payment fees',
  OTHER: 'Other',
}

export interface Expense {
  id: string
  spentOn: string
  category: ExpenseCategory
  amount: number
  note: string | null
  createdAt: string
}

export interface Business {
  from: string
  to: string
  courtRevenue: number
  cafeRevenue: number
  expenses: number
  profit: number
  cafeSupplies: number
  days: { day: string; courtRevenue: number; cafeRevenue: number; expenses: number }[]
  byCategory: { category: ExpenseCategory; amount: number }[]
  /** Court-hours booked out of court-hours open, by weekday (1 Monday) and hour. */
  occupancy: { bookedHours: number; openHours: number; slots: { weekday: number; hour: number; booked: number; open: number }[] }
  averageGamePrice: number
  averageCafeOrder: number
}

// ---- Website traffic ----------------------------------------------------------

export interface TrafficReport {
  from: string
  to: string
  /** The site this report is for (the busiest one unless asked), null when nothing was counted. */
  site: string | null
  sites: { site: string; views: number }[]
  visits: number
  views: number
  days: { day: string; visits: number; views: number }[]
  pages: { path: string; views: number; visits: number }[]
  /** Campaign source, the other site, or "Direct". */
  sources: { name: string; visits: number }[]
  campaigns: { source: string | null; medium: string | null; campaign: string | null; visits: number }[]
  devices: { name: 'PHONE' | 'TABLET' | 'COMPUTER'; visits: number }[]
  funnel: { visits: number; signups: number; firstGames: number; cameBack: number }
}

// ---- Events -------------------------------------------------------------------

export type EventKind = 'TOURNAMENT' | 'MIXER' | 'CLINIC' | 'SOCIAL' | 'LESSON'

export const EVENT_KINDS: Record<EventKind, string> = {
  TOURNAMENT: 'Tournament',
  MIXER: 'Mixer',
  CLINIC: 'Clinic',
  SOCIAL: 'Social',
  LESSON: 'Coaching',
}

export interface ClubEvent {
  id: string
  title: string
  kind: EventKind
  description: string | null
  startsAt: string
  endsAt: string
  capacity: number
  taken: number
  fee: number
  playChips: number
  firstChips: number
  secondChips: number
  thirdChips: number
  status: 'OPEN' | 'CANCELLED' | 'DONE'
  /** The player's own sign-up, if any. */
  myStatus: 'REGISTERED' | 'CHECKED_IN' | 'CANCELLED' | null
  myPlace: number | null
  myPaid: boolean
  podium: { place: number; name: string }[]
  coachId: string | null
  coachName: string | null
}

export interface EventBoard {
  upcoming: ClubEvent[]
  past: ClubEvent[]
}

export interface DeskEvent {
  id: string
  title: string
  kind: EventKind
  startsAt: string
  endsAt: string
  capacity: number
  taken: number
  checkedIn: number
  paidOnline: number
  fee: number
  status: 'OPEN' | 'CANCELLED' | 'DONE'
  coachName: string | null
}

export interface EventEntry {
  id: string
  userId: string
  name: string | null
  phone: string | null
  status: 'REGISTERED' | 'CHECKED_IN'
  place: number | null
  paidOnline: boolean
  createdAt: string
}

// ---- Leaderboard --------------------------------------------------------------

export type LeaderboardBoard = 'DINKS' | 'GAMES'
export type LeaderboardPeriod = 'MONTH' | 'ALL'

export type Tier = 'ROOKIE' | 'RALLY' | 'PRO' | 'CHAMPION'

export const TIER_NAMES: Record<Tier, string> = { ROOKIE: 'Rookie', RALLY: 'Rally', PRO: 'Pro', CHAMPION: 'Champion' }

export interface LeaderboardEntry {
  rank: number
  name: string
  value: number
  me: boolean
  tier: Tier
}

/** The player's tier (from games in the last 90 days) and weekly streak. */
// ---- Challenges -----------------------------------------------------------------

export type ChallengeKind = 'GAMES' | 'CAFE_ORDERS' | 'EVENTS'

/** What counts towards a challenge, as a count: "3 games", "1 café order". */
export const CHALLENGE_UNITS: Record<ChallengeKind, [string, string]> = {
  GAMES: ['game', 'games'],
  CAFE_ORDERS: ['café order', 'café orders'],
  EVENTS: ['event', 'events'],
}

export const countOf = (kind: ChallengeKind, n: number) => `${n} ${CHALLENGE_UNITS[kind][n === 1 ? 0 : 1]}`

export interface Challenge {
  id: string
  title: string
  description: string | null
  kind: ChallengeKind
  target: number
  reward: number
  startsOn: string
  endsOn: string
  state: 'UPCOMING' | 'ON' | 'ENDED'
  progress: number
  done: boolean
}

export interface AdminChallenge {
  id: string
  title: string
  description: string | null
  kind: ChallengeKind
  target: number
  reward: number
  startsOn: string
  endsOn: string
  status: 'ACTIVE' | 'CANCELLED'
  state: 'UPCOMING' | 'ON' | 'ENDED'
  finished: number
  started: number
  dinksPaid: number
}

// ---- Email campaigns -------------------------------------------------------------

export type Segment = 'ALL' | 'ACTIVE' | 'LAPSED' | 'NEVER_PLAYED' | 'TIER' | 'BIRTHDAY_MONTH'

export interface Campaign {
  id: string
  subject: string
  body: string
  segment: Segment
  days: number | null
  tier: Tier | null
  status: 'DRAFT' | 'SENT'
  createdAt: string
  updatedAt: string
  sentAt: string | null
  sentCount: number | null
}

/** Who a campaign would go to right now. withoutConsent: in the group, but said no to club news. */
export interface Audience {
  count: number
  sample: string[]
  withoutConsent: number
  emailOn: boolean
}

// ---- Audit trail -------------------------------------------------------------------

type Role = 'PLAYER' | 'STAFF' | 'ADMIN'

export interface AuditEntry {
  id: string
  actorId: string | null
  actorName: string | null
  actorEmail: string | null
  actorRole: Role | null
  action: string
  target: string | null
  details: Record<string, unknown> | null
  createdAt: string
}

export interface AuditPage {
  entries: AuditEntry[]
  people: { id: string; name: string | null; email: string | null; role: Role }[]
}

// ---- Coaching and packs ------------------------------------------------------------

export interface Coach {
  id: string
  name: string
  bio: string | null
  specialty: string | null
  active: boolean
  sortOrder: number
}

export interface PackType {
  id: string
  name: string
  games: number
  price: number
  validDays: number
  active: boolean
}

export interface Pack {
  id: string
  userId: string
  name: string
  gamesTotal: number
  gamesLeft: number
  price: number
  validDays: number
  status: 'PENDING' | 'ACTIVE' | 'CANCELLED'
  paidVia: string | null
  paidAt: string | null
  expiresAt: string | null
  usable: boolean
}

export type GiftKind = 'DINKS' | 'PACK'

export interface GiftOptions {
  packs: PackType[]
  minRupees: number
  maxRupees: number
  paisePerDink: number
}

/** A gift card. The code only appears once it's paid. */
export interface GiftCard {
  id: string
  code: string | null
  kind: GiftKind
  price: number
  dinks: number | null
  packName: string | null
  packGames: number | null
  packDays: number | null
  fromName: string
  toName: string | null
  message: string | null
  status: 'PENDING' | 'ACTIVE' | 'REDEEMED' | 'CANCELLED'
  paidVia: string | null
  paidAt: string | null
  expiresAt: string | null
  redeemedByName: string | null
  redeemedAt: string | null
}

/** What a gift code holds, for the person who received it. */
export interface GiftPreview {
  kind: GiftKind
  dinks: number | null
  packName: string | null
  packGames: number | null
  packDays: number | null
  fromName: string
  toName: string | null
  message: string | null
  state: 'READY' | 'REDEEMED' | 'EXPIRED' | 'NONE'
  expiresAt: string | null
}

export interface GiftRedeemed {
  kind: GiftKind
  dinks: number | null
  packName: string | null
  packGames: number | null
  fromName: string
}

export interface MyPacks {
  packs: Pack[]
  gamesLeft: number
}

export interface PackSale {
  id: string
  player: string | null
  phone: string | null
  name: string
  price: number
  paidVia: string
  paidAt: string
  soldBy: string | null
}

// ---- Dashboard pulse ---------------------------------------------------------------

export interface Pulse {
  today: { bookedHours: number; openHours: number; games: number; played: number; moneyIn: number; cafeOrders: number; cafeOpen: number; newMembers: number; eventsToday: number; newEnquiries: number }
  week: { bookedHours: number; openHours: number; events: number; eventTaken: number; eventSpots: number; lessons: number; lessonTaken: number; lessonSpots: number }
  members: { total: number; active: number; lapsed: number; neverPlayed: number }
  owed: { dinks: number; dinksRupees: number; expiring30: number; packsActive: number; packGames: number; packSales30: number; packRevenue30: number }
  regulars: { name: string | null; games: number; tier: Tier }[]
}

// ---- Feedback and waitlist -----------------------------------------------------------

export interface FeedbackPending {
  id: string
  startsAt: string
  court: string | null
}

export interface FeedbackSummary {
  asked: number
  answered: number
  average: number
  stars: number[]
  toGoogle: number
  recent: { id: string; name: string | null; phone: string | null; rating: number; comment: string | null; wantsCall: boolean; reviewed: boolean; playedAt: string; answeredAt: string }[]
}

export interface WaitEntry {
  id: string
  eventId: string | null
  startsAt: string
  endsAt: string | null
  what: string
  status: 'WAITING' | 'NOTIFIED'
  notifiedAt: string | null
}

// ---- Leagues and ladders ------------------------------------------------------------

export type LeagueFormat = 'LADDER' | 'LEAGUE'
export type LeaguePlay = 'SINGLES' | 'DOUBLES'
export type LeagueStatus = 'OPEN' | 'RUNNING' | 'DONE' | 'CANCELLED'

export interface League {
  id: string
  name: string
  format: LeagueFormat
  play: LeaguePlay
  description: string | null
  level: GameLevel
  entryFee: number
  maxSides: number
  startsOn: string
  weeks: number | null
  endsOn: string | null
  challengeRange: number
  playDays: number
  matchChips: number
  winChips: number
  firstChips: number
  secondChips: number
  thirdChips: number
  status: LeagueStatus
  sides: number
  mySide: string | null
  myPlace: number | null
  disputed: number
}

export interface LeagueRow {
  sideId: string
  place: number
  name: string
  played: number
  won: number
  lost: number
  gamesFor: number
  gamesAgainst: number
  pointsFor: number
  pointsAgainst: number
  me: boolean
  canChallenge: boolean
  busy: boolean
}

export interface LeagueMatch {
  id: string
  round: number | null
  dueOn: string
  status: 'SCHEDULED' | 'REPORTED' | 'DISPUTED' | 'CONFIRMED' | 'VOID'
  sideA: string
  nameA: string
  sideB: string
  nameB: string
  games: string | null
  winner: string | null
  reportedAt: string | null
  mine: boolean
  action: 'PLAY' | 'CONFIRM' | 'WAIT' | null
}

export interface LeagueSide {
  id: string
  name: string
  phones: string[]
  position: number | null
  paid: boolean
  status: 'ACTIVE' | 'LEFT'
}

export interface LeagueDetail {
  league: League
  table: LeagueRow[]
  matches: LeagueMatch[]
  sides: LeagueSide[]
}

// ---- Open games ---------------------------------------------------------------------

export type GameLevel = 'ANY' | 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'

export const LEVEL_NAMES: Record<GameLevel, string> = {
  ANY: 'Any level',
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
}

export interface OpenGame {
  id: string
  startsAt: string
  endsAt: string
  level: GameLevel
  spots: number
  note: string | null
  status: 'OPEN' | 'FULL' | 'CANCELLED' | 'NO_COURT'
  booked: boolean
  court: string | null
  pricePerHead: number
  players: { id: string; name: string; host: boolean }[]
  mine: boolean
  hosting: boolean
}

// ---- Group bookings ---------------------------------------------------------------

export type GroupKind = 'CORPORATE' | 'PARTY' | 'OTHER'

export interface GroupPackage {
  id: string
  name: string
  kind: GroupKind
  description: string | null
  includes: string[]
  priceFrom: number | null
  priceUnit: 'PERSON' | 'GROUP'
  minPeople: number
  maxPeople: number
  active: boolean
  sortOrder: number
}

export type EnquiryStatus = 'NEW' | 'CONTACTED' | 'QUOTED' | 'BOOKED' | 'LOST'

export interface GroupEnquiry {
  id: string
  packageName: string | null
  kind: GroupKind
  name: string
  company: string | null
  phone: string
  email: string | null
  people: number
  date: string | null
  time: 'MORNING' | 'AFTERNOON' | 'EVENING' | 'FLEXIBLE'
  notes: string | null
  status: EnquiryStatus
  adminNote: string | null
  createdAt: string
  updatedAt: string
}

export interface Level {
  tier: Tier
  games: number
  windowDays: number
  multiplier: number
  nextTier: Tier | null
  gamesToNext: number | null
  nextMultiplier: number | null
  streakWeeks: number
  playedThisWeek: boolean
  weeksToReward: number
  streakChips: number
}

export interface LeaderboardView {
  board: LeaderboardBoard
  period: LeaderboardPeriod
  /** "December 2026" or "All time". */
  periodLabel: string
  /** Everyone on this board (the list shows the top 20). */
  players: number
  entries: LeaderboardEntry[]
  /** You: your place (null if you're not on it or chose to stay off), your total, and whether you're hidden. */
  me: { rank: number | null; value: number; hidden: boolean }
}

export interface SignedIn {
  accessToken: string
  expiresIn: number
  user: Me
}

export interface ChipRow {
  id: string
  delta: number
  reason: string
  note: string | null
  expiresAt: string | null
  createdAt: string
}

export interface Chips {
  balance: number
  expiringIn30Days: number
  nextExpiry: string | null
  history: ChipRow[]
}

export interface Court {
  id: string
  name: string
}

export interface Slot {
  start: string // "18:00:00"
  end: string
  price: number
  label: string | null
  freeCourts: string[]
  /** In a happy hour: the price before the discount (null if no discount), and what it gives. */
  fullPrice: number | null
  offer: string | null
}

export interface HappyHour {
  id: string
  name: string
  days: number
  start: string
  end: string
  discountPercent: number
  dinksMultiplier: number
  startsOn: string | null
  endsOn: string | null
  active: boolean
  offer: string
}

export interface WinBackView {
  settings: { enabled: boolean; afterDays: number; dinks: number; everyDays: number }
  results: { sent: number; cameBack: number; dinksGiven: number; waiting: number }
}

export interface Availability {
  date: string
  slotMinutes: number
  maxSlots: number
  maxChipShare: number
  courts: Court[]
  slots: Slot[]
  /** Courts shut that day, with the note players see. */
  closures?: Closure[]
}

/** A court (or the whole club, when courtId is null) closed for a while. */
export interface Closure {
  id: string
  courtId: string | null
  courtName: string | null
  startsAt: string
  endsAt: string
  reason: string
}

/** A booking already in a closure's time, for the admin to call about. */
export interface ClosureClash {
  bookingId: string
  courtName: string
  startsAt: string
  endsAt: string
  playerName: string | null
  playerPhone: string | null
}

export interface ClosureRow {
  closure: Closure
  clashes: ClosureClash[]
}

export type BookingStatus = 'CONFIRMED' | 'PLAYED' | 'CANCELLED' | 'NO_SHOW' | 'CLAIMED' | 'REJECTED'

export interface Booking {
  id: string
  courtId: string | null
  courtName: string | null
  startsAt: string
  endsAt: string
  source: 'SITE' | 'DISTRICT' | 'HUDLE' | 'WALKIN'
  externalRef: string | null
  status: BookingStatus
  amount: number
  chipsUsed: number
  /** Rupees the Dinks covered. */
  chipsValue: number
  toPay: number
  payMode: 'AT_CLUB' | 'ONLINE' | 'PARTNER' | 'PACK'
  chipsToEarn: number
  canCancel: boolean
  note: string | null
  playerName: string | null
  playerPhone: string | null
}

export interface CourtRow extends Court {
  active: boolean
  sortOrder: number
}

export interface PriceRow {
  days: number[] // 1 = Monday ... 7 = Sunday
  start: string
  end: string
  pricePerHour: number
  label: string | null
}

export const put = <T,>(path: string, body: unknown) =>
  api<T>(path, { method: 'PUT', body: JSON.stringify(body) })

export interface ReferralSummary {
  code: string
  invitedBy: string | null
  canEnterCode: boolean
  friendChips: number
  referrerChips: number
  earned: number
  friends: { name: string; status: 'PENDING' | 'REWARDED' | 'CAPPED'; joinedAt: string }[]
}

// ---- Café --------------------------------------------------------------------

export type Diet = 'VEG' | 'EGG' | 'NONVEG'

export interface MenuItem {
  id: string
  categoryId: string
  name: string
  description: string | null
  price: number
  diet: Diet
  tags: string[]
  photoUrl: string | null
  inStock: boolean
  active: boolean
  sortOrder: number
  /** Per serving. Any value can be missing. */
  nutrition: Nutrition | null
}

export interface Nutrition {
  calories: number | null
  protein: number | null
  carbs: number | null
  fat: number | null
}

export interface PartnerLinks {
  districtUrl: string
  hudleUrl: string
}

export interface MenuCategory {
  id: string
  name: string
  active: boolean
  sortOrder: number
  items: MenuItem[]
}

export interface Menu {
  openNow: boolean
  opens: string
  closes: string
  acceptingOrders: boolean
  tables: number
  categories: MenuCategory[]
}

export type OrderStatus = 'PLACED' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED'

export interface CafeOrder {
  id: string
  number: number
  status: OrderStatus
  destination: 'COURT' | 'TABLE' | 'PICKUP'
  spot: string | null
  scheduledFor: string | null
  items: { name: string; price: number; qty: number; note: string | null }[]
  subtotal: number
  chipsUsed: number
  /** Rupees the Dinks covered. */
  chipsValue: number
  toPay: number
  paid: boolean
  paidMethod: string | null
  chipsToEarn: number
  note: string | null
  cancelReason: string | null
  createdAt: string
  updatedAt: string
  playerName: string | null
  playerPhone: string | null
}

export interface CafeSettings {
  open: string
  close: string
  acceptingOrders: boolean
  tables: number
}

// ---- Admin insights ------------------------------------------------------------

export interface InsightDay {
  day: string
  signups: number
  games: number
  courtRevenue: number
  cafeRevenue: number
  cafeOrders: number
}

export interface Overview {
  from: string
  to: string
  courtRevenue: number
  cafeRevenue: number
  games: number
  cafeOrders: number
  players: { total: number; newInRange: number; active: number; repeat: number; playedOnce: number }
  channels: { source: string; played: number; upcoming: number; noShows: number; cancelled: number; revenue: number }[]
  chips: { issued: number; redeemed: number; expired: number; outstanding: number; issuedBy: Record<string, number> }
  days: InsightDay[]
  /** treatGiven: this year's birthday Dinks are already in their account. */
  birthdays: { id: string; name: string | null; phone: string | null; date: string; inDays: number; treatGiven: boolean }[]
}

export interface CafeInsights {
  from: string
  to: string
  orders: number
  revenue: number
  paidInMoney: number
  chipsUsed: number
  averageOrder: number
  customers: number
  repeatCustomers: number
  cancelled: number
  afterGameOrders: number
  playersWhoOrderedAfterPlaying: number
  playersWhoPlayed: number
  days: InsightDay[]
  hours: { hour: number; orders: number; revenue: number }[]
  topItems: { name: string; qty: number; revenue: number }[]
  slowItems: { name: string; qty: number; revenue: number }[]
  destinations: { destination: 'COURT' | 'TABLE' | 'PICKUP'; orders: number; revenue: number }[]
}

export interface PlayerRow {
  id: string
  name: string | null
  phone: string | null
  email: string | null
  birthday: string | null
  role: 'PLAYER' | 'STAFF' | 'ADMIN'
  joinedAt: string
  games: number
  lastPlayed: string | null
  courtSpend: number
  cafeOrders: number
  cafeSpend: number
  chips: number
  marketingConsent: boolean
}

export interface PlayerDetail {
  player: PlayerRow
  referralCode: string
  invitedBy: string | null
  friendsInvited: number
  favourites: string[]
  usualTime: string | null
  timeline: { at: string; kind: 'BOOKING' | 'CAFE' | 'CHIPS'; title: string; detail: string | null; amount: number | null; chips: number | null }[]
}

/**
 * The API sends photo paths like /api/public/media/123. When the API lives on
 * its own address, point them there; same-address setups use them as they are.
 */
export function assetUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined
  if (/^https?:\/\//.test(path) || !/^https?:\/\//.test(BASE)) return path
  return BASE.replace(/\/api\/?$/, '') + path
}
