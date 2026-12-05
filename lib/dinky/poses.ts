/**
 * Dinky's artwork: one picture per mood or festival, all drawn on the same
 * frame (401 x 420, feet at the bottom centre) so swapping one for another
 * never makes him jump. Files live in public/dinky.
 */
import type { ThemeSpec } from '@/lib/themes'

export type Pose =
  | 'idle' | 'wave' | 'sad' | 'excited' | 'amazed' | 'sleepy' | 'paddle' | 'waiter'
  | 'holi' | 'christmas' | 'newyear' | 'diwali' | 'anniversary' | 'birthday' | 'party'
  // The footer Dinky's quiet moments (FooterPenguin).
  | 'sip' | 'lookleft' | 'lookright' | 'sit' | 'rest' | 'sleep' | 'wake'

/** Width / height of every picture. */
export const DINKY_ASPECT = 401 / 420

/** The few pictures wider than the usual 401 px frame (lying down needs room). */
export const POSE_WIDTH: Partial<Record<Pose, number>> = { sleep: 414 }

export const poseSrc = (pose: Pose) => `/dinky/${pose}.webp`

/** The festival outfit (from the site theme) he wears instead of his usual look. */
export function festivalPose(outfit: ThemeSpec['outfit'] | undefined): Pose | null {
  switch (outfit) {
    case 'santa': return 'christmas'
    case 'holi': return 'holi'
    case 'garland': return 'diwali'
    case 'newyear': return 'newyear'
    case 'anniversary': return 'anniversary'
    case 'party': return 'party'
    default: return null
  }
}
