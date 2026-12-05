'use client'

import type { MenuItem, Nutrition } from '@/lib/club/api'

/** 15 g of protein or more in one serving counts as high protein. */
export const HIGH_PROTEIN = 15

export const isHighProtein = (item: MenuItem) => (item.nutrition?.protein ?? 0) >= HIGH_PROTEIN

const hasAny = (n: Nutrition | null | undefined): n is Nutrition =>
  !!n && (n.calories != null || n.protein != null || n.carbs != null || n.fat != null)

/** Adds up a cart's nutrition. Values the café hasn't entered count as zero and are flagged. */
export function totals(lines: { item: MenuItem; qty: number }[]) {
  const sum = { calories: 0, protein: 0, carbs: 0, fat: 0 }
  let missing = false
  for (const { item, qty } of lines) {
    const n = item.nutrition
    if (!hasAny(n)) {
      missing = true
      continue
    }
    sum.calories += (n.calories ?? 0) * qty
    sum.protein += (n.protein ?? 0) * qty
    sum.carbs += (n.carbs ?? 0) * qty
    sum.fat += (n.fat ?? 0) * qty
  }
  return { ...sum, missing }
}

/** One line under a menu item: protein first (what most players look for), then carbs, fat and calories. */
export function MacroLine({ n }: { n: Nutrition | null | undefined }) {
  if (!hasAny(n)) return null
  return (
    <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-mist/60" aria-label="Nutrition per serving">
      {n.protein != null && (
        <span className="rounded-full bg-lime/12 px-1.5 py-0.5 font-semibold text-lime">{n.protein} g protein</span>
      )}
      {n.carbs != null && <span>{n.carbs} g carbs</span>}
      {n.fat != null && <span>{n.fat} g fat</span>}
      {n.calories != null && <span>{n.calories} kcal</span>}
    </p>
  )
}

/** The whole order's nutrition, as four small tiles. */
export function MacroTotals({ lines }: { lines: { item: MenuItem; qty: number }[] }) {
  const t = totals(lines)
  if (t.calories + t.protein + t.carbs + t.fat === 0) return null
  const tiles: [string, string, boolean][] = [
    ['Protein', `${t.protein} g`, true],
    ['Carbs', `${t.carbs} g`, false],
    ['Fat', `${t.fat} g`, false],
    ['Energy', `${t.calories} kcal`, false],
  ]
  return (
    <div>
      <p className="text-xs font-semibold text-mist/60">This order adds up to</p>
      <dl className="mt-2 grid grid-cols-4 gap-1.5 text-center">
        {tiles.map(([label, value, lead]) => (
          <div key={label} className={`rounded-xl px-1 py-2 ${lead ? 'bg-lime/12 text-lime' : 'bg-white/5'}`}>
            <dd className="font-display text-sm font-bold tabular-nums">{value}</dd>
            <dt className={`text-[10px] ${lead ? 'text-lime/80' : 'text-mist/50'}`}>{label}</dt>
          </div>
        ))}
      </dl>
      {t.missing && <p className="mt-1.5 text-[10px] text-mist/40">Some items don&apos;t have nutrition details yet, so the real total is a little higher.</p>}
    </div>
  )
}
