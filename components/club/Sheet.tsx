'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/**
 * A panel that slides up from the bottom on phones and sits in the middle
 * (or on the right) on bigger screens. Always has a clear way back: a labelled
 * back button, a close button, Escape, and tapping outside.
 */
export function Sheet({
  title,
  backLabel = 'Back',
  onClose,
  children,
  side = 'center',
  footer,
}: {
  title: string
  backLabel?: string
  onClose: () => void
  children: ReactNode
  side?: 'center' | 'right'
  /** Stays pinned at the bottom, e.g. the main button. */
  footer?: ReactNode
}) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    // The page behind shouldn't scroll while the sheet is open.
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  const shape =
    side === 'right'
      ? 'club-slide-in-right h-full w-full max-w-md rounded-none border-l sm:rounded-l-3xl'
      : 'club-slide-up mx-auto max-h-[92svh] w-full max-w-xl rounded-t-3xl border-t sm:mb-8 sm:rounded-3xl sm:border'

  return (
    <div
      className={`club-fade fixed inset-0 z-40 flex bg-night/70 backdrop-blur-sm ${side === 'right' ? 'justify-end' : 'items-end sm:items-center'}`}
      onClick={onClose}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`flex flex-col border-white/10 bg-ink outline-none ${shape}`}
      >
        {side === 'center' && <div className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-white/15 sm:hidden" aria-hidden />}
        <header className="flex shrink-0 items-center gap-2 border-b border-white/8 px-3 py-3 sm:px-4">
          <button
            type="button"
            onClick={onClose}
            className="group flex items-center gap-1.5 rounded-full py-1.5 pl-2 pr-3 text-sm font-semibold text-mist/75 transition-colors hover:bg-white/8 hover:text-cream"
          >
            <svg viewBox="0 0 20 20" className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden>
              <path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {backLabel}
          </button>
          <h2 className="min-w-0 flex-1 truncate text-center font-display text-lg font-extrabold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-9 place-items-center rounded-full text-mist/60 transition-colors hover:bg-white/8 hover:text-cream"
          >
            <svg viewBox="0 0 20 20" className="size-4" aria-hidden>
              <path d="M5 5l10 10M15 5 5 15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="shrink-0 border-t border-white/8 px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  )
}
