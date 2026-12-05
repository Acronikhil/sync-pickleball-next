'use client'

import type { Diet } from '@/lib/club/api'

const LOOK: Record<Diet, [string, string]> = {
  VEG: ['border-emerald-400', 'bg-emerald-400'],
  EGG: ['border-amber-300', 'bg-amber-300'],
  NONVEG: ['border-red-400', 'bg-red-400'],
}
const LABEL: Record<Diet, string> = { VEG: 'Vegetarian', EGG: 'Contains egg', NONVEG: 'Non-vegetarian' }

/** The square-with-a-dot mark used on Indian menus. */
export function DietMark({ diet }: { diet: Diet }) {
  const [border, dot] = LOOK[diet]
  return (
    <span className={`mt-0.5 grid size-3.5 shrink-0 place-items-center rounded-[3px] border ${border}`} title={LABEL[diet]}>
      <span className={`size-1.5 rounded-full ${dot}`} />
      <span className="sr-only">{LABEL[diet]}</span>
    </span>
  )
}
