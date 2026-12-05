/**
 * Dinky's brain: the one place that decides which animation is showing.
 *
 * Everything (booking events, hovering Book Now, inactivity, coming back)
 * asks the controller for a state. The controller applies simple rules so
 * animations never fight:
 *
 * - Each state has a priority. A request only replaces the current state if
 *   it matters at least as much (a hover can't interrupt a celebration).
 * - Temporary states return to IDLE on their own after their duration.
 * - SLEEPY lasts until the visitor does something, then Dinky wakes up.
 * - Asking for the state that's already playing does nothing, so repeated
 *   events don't restart or glitch an animation.
 *
 * It's a tiny store with no dependencies: components subscribe with
 * useDinky() and re-render when the state changes.
 */

export type DinkyState = 'IDLE' | 'EXCITED' | 'SAD' | 'CELEBRATE' | 'GIFT' | 'HOVER' | 'SLEEPY' | 'WELCOME_BACK'

const PRIORITY: Record<DinkyState, number> = {
  CELEBRATE: 60, // a confirmed booking beats everything
  GIFT: 55, // handing over Dinks that were just credited
  SAD: 50, // an abandoned booking beats everything but these two
  EXCITED: 40,
  WELCOME_BACK: 30,
  HOVER: 20,
  SLEEPY: 10,
  IDLE: 0,
}

/** How long each temporary state plays before going back to IDLE, in ms. */
export const DURATION: Partial<Record<DinkyState, number>> = {
  EXCITED: 1900,
  SAD: 3700, // about 0.7 s to settle into the sad face, then 3 s held
  CELEBRATE: 3600,
  GIFT: 3800,
  HOVER: 1100, // minimum; stays while the pointer is on Book Now
  WELCOME_BACK: 2500,
}

export interface DinkySnapshot {
  state: DinkyState
  /** Bumps on every new animation, so components can restart it cleanly. */
  seq: number
  /** True for a moment after waking up, for the stretch. */
  waking: boolean
  /** Where to look (in SVG units, -4..4) while hovering Book Now. */
  look: { x: number; y: number }
  /** For GIFT: how many Dinks, and why (shown in his little tag). */
  gift: { amount: number; label: string } | null
}

type Listener = () => void

let snapshot: DinkySnapshot = { state: 'IDLE', seq: 0, waking: false, look: { x: 0, y: 0 }, gift: null }
const listeners = new Set<Listener>()
let backTimer: ReturnType<typeof setTimeout> | undefined
let wakeTimer: ReturnType<typeof setTimeout> | undefined
let hoverHeld = false
/** Dinkys on screen right now, and where (for looking at Book Now). */
const mounted = new Set<Element>()

function emit(next: Partial<DinkySnapshot>) {
  snapshot = { ...snapshot, ...next }
  listeners.forEach((l) => l())
}

function scheduleIdle(state: DinkyState) {
  clearTimeout(backTimer)
  const ms = DURATION[state]
  if (!ms) return
  backTimer = setTimeout(() => {
    // A hover that's still held keeps Dinky looking at the button.
    if (state === 'HOVER' && hoverHeld) return
    if (snapshot.state === state) emit({ state: 'IDLE' })
  }, ms)
}

export const dinky = {
  get: () => snapshot,

  subscribe(listener: Listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  /** Asks for a state. Returns whether it was accepted. */
  request(state: DinkyState, opts: { look?: { x: number; y: number }; gift?: DinkySnapshot['gift'] } = {}): boolean {
    const current = snapshot.state
    if (state === current && state !== 'IDLE') {
      if (opts.look) emit({ look: opts.look })
      // More Dinks while he's still handing some over: add them to the tag.
      if (state === 'GIFT' && opts.gift && snapshot.gift) {
        emit({ gift: { amount: snapshot.gift.amount + opts.gift.amount, label: opts.gift.label } })
        scheduleIdle(state)
        return true
      }
      return false
    }
    if (state !== 'IDLE' && PRIORITY[state] < PRIORITY[current]) return false
    // Sleep only comes from a calm, idle Dinky.
    if (state === 'SLEEPY' && current !== 'IDLE') return false
    clearTimeout(wakeTimer)
    emit({ state, seq: snapshot.seq + 1, waking: false, look: opts.look ?? { x: 0, y: 0 }, gift: opts.gift ?? null })
    scheduleIdle(state)
    return true
  },

  /** The visitor did something: a sleeping Dinky wakes up with a stretch. */
  wake() {
    if (snapshot.state !== 'SLEEPY') return
    emit({ state: 'IDLE', seq: snapshot.seq + 1, waking: true })
    clearTimeout(wakeTimer)
    wakeTimer = setTimeout(() => emit({ waking: false }), 1000)
  },

  hoverStart(look: { x: number; y: number }) {
    hoverHeld = true
    dinky.request('HOVER', { look })
  },

  /** Each visible Dinky registers itself; returns the unregister function. */
  register(el: Element) {
    mounted.add(el)
    return () => mounted.delete(el)
  },

  /** Is any Dinky on screen to show a reaction? */
  isShown: () => mounted.size > 0,

  /** The first Dinky that's actually visible, for aiming his eyes. */
  anchor(): Element | undefined {
    for (const el of mounted) {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.bottom > 0 && r.top < window.innerHeight) return el
    }
    return undefined
  },

  hoverEnd() {
    hoverHeld = false
    if (snapshot.state === 'HOVER') scheduleIdle('HOVER')
  },

  /**
   * The visitor left the page (another tab, the booking site, the back
   * button). Short reactions to the pointer end now, so he's calm when they
   * come back instead of still staring at Book Now. Bigger moments (a sad or
   * celebrating Dinky, Dinks being handed over) are kept.
   */
  calm() {
    hoverHeld = false
    if (snapshot.state === 'HOVER' || snapshot.state === 'EXCITED') {
      clearTimeout(backTimer)
      emit({ state: 'IDLE', look: { x: 0, y: 0 } })
    }
  },
}
