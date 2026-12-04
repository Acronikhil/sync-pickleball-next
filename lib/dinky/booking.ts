/**
 * Booking events for Dinky, based on what actually happened, never on page
 * navigation alone.
 *
 * Our own booking flow (/club/book) reports:
 *   entered()    the booking screen opened             -> EXCITED
 *   started()    a time was picked: real booking intent
 *   confirmed()  the API confirmed the booking          -> CELEBRATE
 *   left()       the booking screen closed. Only if a booking was started
 *                and not confirmed does this count as abandoned -> SAD.
 *                Just looking at the page and leaving is not abandonment.
 *
 * If the visitor leaves the club area altogether, the abandonment is kept
 * for a couple of minutes so the next Dinky they see (on the home page, say)
 * can still react, once.
 *
 * Bookings made on District or Hudle happen on their sites, which don't tell
 * us when a booking is completed or dropped, so they never trigger SAD or
 * CELEBRATE. See docs in the Sync Club repo.
 */
import { dinky } from './controller'

const INTENT = 'dinky-booking-intent'
const ABANDONED = 'dinky-booking-abandoned'
/** How long a saved abandonment stays worth reacting to. */
const ABANDON_TTL = 2 * 60_000

const store = () => {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export const booking = {
  entered() {
    dinky.request('EXCITED')
  },

  started() {
    store()?.setItem(INTENT, String(Date.now()))
  },

  confirmed() {
    store()?.removeItem(INTENT)
    store()?.removeItem(ABANDONED)
    dinky.request('CELEBRATE')
  },

  /** The booking screen is going away. */
  left() {
    const s = store()
    if (!s?.getItem(INTENT)) return
    s.removeItem(INTENT)
    s.setItem(ABANDONED, String(Date.now()))
    // A Dinky that's on screen right now (the club's) reacts straight away.
    // Otherwise it stays saved for the next Dinky to appear.
    if (dinky.isShown() && dinky.request('SAD')) s.removeItem(ABANDONED)
  },

  /** For a Dinky appearing on a new page: react to a recent abandonment, once. */
  consumeAbandoned() {
    const s = store()
    const at = Number(s?.getItem(ABANDONED) ?? 0)
    if (!at) return
    s?.removeItem(ABANDONED)
    if (Date.now() - at < ABANDON_TTL) dinky.request('SAD')
  },
}
