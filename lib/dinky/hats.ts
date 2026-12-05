/**
 * Festival hats Dinky keeps on whatever he's doing. The festival pictures
 * (christmas.webp and friends) have the outfit drawn in, but his reactions
 * (sad, excited, asleep...) are everyday pictures, so the hat goes on top of
 * them as its own layer, placed on his head in each pose.
 *
 * Positions are in % of the 401 x 420 picture frame: where the hat's box
 * starts (x, y), how wide it is (w), and a tilt in degrees (r) for poses
 * where his head leans. Measured from the pictures in public/dinky.
 */
import type { ThemeSpec } from '@/lib/themes'
import type { Pose } from './poses'

export interface HatPlace {
  x: number
  y: number
  w: number
  r: number
}

export interface Hat {
  src: string
  /** Poses that get the hat. Festival pictures already wear theirs, so they're left out. */
  on: Partial<Record<Pose, HatPlace>>
  /** The point it tilts around (CSS transform-origin), if not the middle of the picture. */
  origin?: string
}

const SANTA: Hat = {
  src: '/dinky/hat-santa.webp',
  on: {
    idle: { x: 36.9, y: 11.0, w: 45.9, r: 0 },
    wave: { x: 40.8, y: 15.3, w: 43.7, r: 0 },
    sad: { x: 37.1, y: 11.4, w: 45.2, r: 0 },
    excited: { x: 38.4, y: 10.8, w: 45.5, r: 0 },
    amazed: { x: 37.5, y: 10.1, w: 43.7, r: 0 },
    sleepy: { x: 41.3, y: 12.2, w: 43.7, r: 0 },
    paddle: { x: 38.8, y: 10.0, w: 44.8, r: 0 },
    waiter: { x: 37.6, y: 8.9, w: 44.4, r: 0 },
    sip: { x: 37.0, y: 11.5, w: 43.7, r: 0 },
    lookleft: { x: 37.9, y: 11.0, w: 45.9, r: 0 },
    lookright: { x: 36.1, y: 11.0, w: 45.5, r: 0 },
    sit: { x: 37.7, y: 18.3, w: 43.0, r: 0 },
    rest: { x: 37.8, y: 15.5, w: 43.7, r: 0 },
    sleep: { x: 5.5, y: 44.9, w: 45.2, r: -18 },
    wake: { x: 37.7, y: 15.6, w: 43.4, r: 0 },
  },
}

/**
 * Hats drawn on the Santa hat's canvas: same width, so they sit on the same
 * spot of his head in every pose, plus `above` units of extra room on top for
 * a tall hat (the Santa hat's canvas is 184 x 105).
 */
function onSantaSpots(src: string, above: number): Hat {
  const on: Hat['on'] = {}
  for (const [pose, p] of Object.entries(SANTA.on) as [Pose, HatPlace][]) {
    // The extra room, in % of the 420 px frame height.
    on[pose] = { ...p, y: p.y - (p.w * 401 * above) / 184 / 420 }
  }
  // Tilt around the same point the Santa hat does.
  return { src, on, origin: `50% ${((52.5 + above) / (105 + above)) * 100}%` }
}

/** New Year: a gold and purple party cone (drawn in public/dinky/hat-party.svg). */
const PARTY_CONE = onSantaSpots('/dinky/hat-party.svg', 120)

/** The hat for the site's festival outfit, if that festival has one. */
export function festivalHat(outfit: ThemeSpec['outfit'] | undefined): Hat | null {
  switch (outfit) {
    case 'santa': return SANTA
    case 'newyear': return PARTY_CONE
    default: return null
  }
}
