'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

export interface Option<T extends string | number> {
  value: T
  label: string
  /** A short second line, e.g. "3 courts free". */
  hint?: string
}

/**
 * The club's dropdown. Looks the same on every phone and browser (the
 * native one shows dark text on our dark menu), works with the keyboard
 * (arrows, Enter, Escape, typing a letter) and with screen readers.
 */
export function Select<T extends string | number>({
  value,
  options,
  onChange,
  label,
  placeholder = 'Choose…',
  disabled = false,
  className = '',
}: {
  value: T | '' | null | undefined
  options: Option<T>[]
  onChange: (value: T) => void
  /** Read out by screen readers. Shown by the caller, not here. */
  label: string
  placeholder?: string
  disabled?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const id = useId()
  const selected = options.find((o) => o.value === value)

  // Close when tapping anywhere else.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  // Keep the highlighted option in view.
  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  function openList() {
    if (disabled) return
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }

  function choose(i: number) {
    const o = options[i]
    if (!o) return
    onChange(o.value)
    setOpen(false)
  }

  function onKey(e: KeyboardEvent) {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        openList()
      }
      return
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(options.length - 1, a + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0) }
    else if (e.key === 'End') { e.preventDefault(); setActive(options.length - 1) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active) }
    else if (e.key === 'Escape' || e.key === 'Tab') setOpen(false)
    else if (e.key.length === 1) {
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()))
      if (i >= 0) setActive(i)
    }
  }

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKey}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-night/60 px-3 py-2.5 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          open ? 'border-lime' : 'border-white/15 hover:border-white/30'
        }`}
      >
        <span className={`truncate ${selected ? 'text-cream' : 'text-mist/45'}`}>{selected?.label ?? placeholder}</span>
        <svg viewBox="0 0 20 20" className={`size-4 shrink-0 text-mist/60 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden>
          <path d="M5 7.5 10 12.5 15 7.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          className="club-pop absolute left-0 right-0 z-50 mt-1.5 max-h-64 min-w-[10rem] overflow-y-auto rounded-xl border border-white/12 bg-ink p-1 shadow-2xl shadow-black/50"
        >
          {options.map((o, i) => {
            const isSelected = o.value === value
            return (
              <li
                key={String(o.value)}
                id={`${id}-${i}`}
                role="option"
                aria-selected={isSelected}
                onPointerEnter={() => setActive(i)}
                onClick={() => choose(i)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ${
                  i === active ? 'bg-white/10 text-cream' : 'text-mist/80'
                }`}
              >
                <span>
                  {o.label}
                  {o.hint && <span className="ml-2 text-xs text-mist/45">{o.hint}</span>}
                </span>
                {isSelected && <span className="text-lime" aria-hidden>✓</span>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
