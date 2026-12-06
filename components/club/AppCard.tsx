'use client'

import { useEffect, useState } from 'react'
import {
  canPromptInstall,
  disablePush,
  enablePush,
  isIos,
  onInstallChange,
  promptInstall,
  pushState,
  runningAsApp,
  type PushState,
} from '@/lib/club/app'

const HIDE_KEY = 'club-app-card-hidden'

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="inline size-4 -translate-y-0.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-label="Share">
      <path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  )
}

/**
 * Sync Club on the phone: add it to the home screen (it then opens like an
 * app), and switch notifications on for "your order is ready", game
 * reminders and Dinks. On the home page it hides itself once both are done
 * or the member says "not now"; on the details page (always) it's the switch.
 */
export function AppCard({ always = false }: { always?: boolean }) {
  const [ready, setReady] = useState(false)
  const [installed, setInstalled] = useState(false)
  const [canInstall, setCanInstall] = useState(false)
  const [push, setPush] = useState<PushState>('unavailable')
  const [hidden, setHidden] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const sync = () => {
      setInstalled(runningAsApp() || localStorage.getItem('club-installed') === '1')
      setCanInstall(canPromptInstall())
      setPush(pushState())
    }
    sync()
    const until = Number(localStorage.getItem(HIDE_KEY) ?? 0)
    setHidden(Date.now() < until)
    setReady(true)
    return onInstallChange(sync)
  }, [])

  if (!ready) return null
  const ios = isIos()
  const showInstall = !installed && (canInstall || ios)
  const showPush = push !== 'unavailable'
  if (!always && (hidden || (!showInstall && (push === 'on' || !showPush)))) return null
  if (always && !showInstall && !showPush) return null

  async function toggle() {
    setBusy(true)
    setError(null)
    try {
      setPush(push === 'on' ? await disablePush() : await enablePush())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t work. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-3xl border border-lilac/25 bg-gradient-to-br from-lilac/[0.08] to-transparent p-5 lg:col-span-2">
      <div className="flex items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/club-icons/icon-192.png" alt="" className="size-12 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-bold">Sync Club on your phone</h2>
          <p className="mt-0.5 text-sm text-mist/65">Opens like an app, and tells you when your order is ready, before your game, and when Dinks land.</p>
        </div>
        {!always && (
          <button
            type="button"
            onClick={() => {
              localStorage.setItem(HIDE_KEY, String(Date.now() + 14 * 86_400_000))
              setHidden(true)
            }}
            className="shrink-0 text-sm text-mist/50 hover:text-cream"
          >
            Not now
          </button>
        )}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {showInstall && (
          <div className="rounded-2xl bg-white/[0.04] p-4 text-sm">
            <p className="font-semibold text-cream">Add to your home screen</p>
            {canInstall ? (
              <button
                type="button"
                onClick={async () => setInstalled(await promptInstall())}
                className="club-press mt-3 rounded-full bg-lime px-4 py-2 font-semibold text-night"
              >
                Add Sync Club
              </button>
            ) : (
              <p className="mt-1 text-mist/65">
                In Safari, tap <ShareIcon /> Share, then <strong className="text-cream">Add to Home Screen</strong>.
              </p>
            )}
          </div>
        )}
        {showPush && (
          <div className="rounded-2xl bg-white/[0.04] p-4 text-sm">
            <p className="font-semibold text-cream">Notifications on this phone</p>
            {push === 'needs-install' ? (
              <p className="mt-1 text-mist/65">On iPhone, add Sync Club to your home screen first, then switch them on from there.</p>
            ) : push === 'blocked' ? (
              <p className="mt-1 text-mist/65">They&apos;re blocked for this site. Allow notifications in your browser&apos;s site settings, then come back.</p>
            ) : (
              <div className="mt-3 flex items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={push === 'on'}
                  disabled={busy}
                  onClick={toggle}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${push === 'on' ? 'bg-lime' : 'bg-white/15'}`}
                >
                  <span className={`absolute top-1 size-5 rounded-full bg-night transition-all ${push === 'on' ? 'left-6' : 'left-1 bg-cream'}`} />
                  <span className="sr-only">Notifications</span>
                </button>
                <span className="text-mist/70">{busy ? 'One moment…' : push === 'on' ? 'On' : 'Off'}</span>
              </div>
            )}
            {error && <p className="mt-2 text-coral" role="alert">{error}</p>}
          </div>
        )}
      </div>
    </section>
  )
}
