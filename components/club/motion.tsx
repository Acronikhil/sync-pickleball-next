'use client'

import { useEffect, useRef, useState } from 'react'

/** A pickleball: lime, with its holes. */
export function Ball({ className = 'size-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <circle cx="20" cy="20" r="18" fill="#d8f65a" />
      <circle cx="20" cy="20" r="18" fill="url(#club-ball-shine)" />
      {[[13, 12], [24, 10], [30, 19], [11, 23], [20, 20], [26, 29], [15, 31]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.1" fill="#9cba2d" />
      ))}
      <defs>
        <radialGradient id="club-ball-shine" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  )
}

/** Loading: a ball bouncing on the spot, with its shadow. */
export function BallLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-1 py-6" role="status" aria-label={label}>
      <Ball className="club-ball-hop size-8" />
      <div className="club-ball-shadow h-1.5 w-7 rounded-full bg-black/60 blur-[1px]" aria-hidden />
    </div>
  )
}

const CONFETTI = ['#d8f65a', '#b7a2f2', '#ff8a65', '#9085e9', '#199e70']

/** For "you're booked" and "order sent": a ball drops onto the court and a little confetti pops. */
export function Celebrate() {
  return (
    <div className="relative mx-auto h-32 w-32" aria-hidden>
      <div className="absolute bottom-2 left-1/2 h-2 w-16 -translate-x-1/2 rounded-full bg-black/40 blur-sm" />
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
        <Ball className="club-ball-drop size-16" />
      </div>
      {Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2
        return (
          <span
            key={i}
            className="club-confetti absolute bottom-10 left-1/2 h-2.5 w-1.5 rounded-sm"
            style={{
              background: CONFETTI[i % CONFETTI.length],
              ['--dx' as string]: `${Math.cos(angle) * (50 + (i % 3) * 18)}px`,
              ['--dy' as string]: `${Math.sin(angle) * (40 + (i % 4) * 12) - 30}px`,
            }}
          />
        )
      })}
    </div>
  )
}

/** Rolls a number up to its value, quickly. Shows the final value straight away for reduced motion. */
export function CountUp({ value, duration = 700 }: { value: number; duration?: number }) {
  const [shown, setShown] = useState(value)
  const from = useRef(0)

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still) {
      setShown(value)
      from.current = value
      return
    }
    const start = performance.now()
    const begin = from.current
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setShown(Math.round(begin + (value - begin) * eased))
      if (t < 1) frame = requestAnimationFrame(tick)
      else from.current = value
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, duration])

  return <>{shown.toLocaleString('en-IN')}</>
}
