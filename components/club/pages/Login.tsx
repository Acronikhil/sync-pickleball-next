'use client'

import { AuthLayout } from '@/components/club/ui'
import { useEffect, useRef, useState } from 'react'
import { api, ApiError, post, type SignedIn } from '@/lib/club/api'
import { useAuth } from '@/lib/club/auth'
import { savedInviteCode } from '@/lib/club/referral'

/** The parts of Google's sign-in script we use. */
interface GoogleId {
  initialize(options: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: 'popup' }): void
  renderButton(el: HTMLElement, options: Record<string, string | number>): void
}
// The website's admin also declares window.google, with a narrower type, so read it through this.
const gsi = () => (window as unknown as { google?: { accounts: { id: GoogleId } } }).google

const SCRIPT = 'https://accounts.google.com/gsi/client'

function loadGoogle(): Promise<GoogleId> {
  const g = gsi()
  if (g) return Promise.resolve(g.accounts.id)
  return new Promise((resolve, reject) => {
    const tag = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`) ?? document.createElement('script')
    tag.addEventListener('load', () => (gsi() ? resolve(gsi()!.accounts.id) : reject(new Error('no google'))))
    tag.addEventListener('error', () => reject(new Error('blocked')))
    if (!tag.src) {
      tag.src = SCRIPT
      tag.async = true
      document.head.appendChild(tag)
    }
  })
}

/** Sign in with Google. A Google account we haven't seen before becomes a new player. */
export function Login() {
  const { signedIn } = useAuth()
  const button = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([api<{ googleClientId: string }>('/auth/config'), loadGoogle()])
      .then(([config, google]) => {
        if (cancelled || !button.current) return
        google.initialize({
          client_id: config.googleClientId,
          ux_mode: 'popup',
          callback: async ({ credential }) => {
            setBusy(true)
            setError(null)
            try {
              signedIn(await post<SignedIn>('/auth/google', { idToken: credential }))
            } catch (e) {
              setError(e instanceof ApiError ? e.message : 'Could not sign you in. Please try again.')
            } finally {
              setBusy(false)
            }
          },
        })
        google.renderButton(button.current, {
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: Math.min(button.current.clientWidth || 320, 400),
        })
        setReady(true)
      })
      .catch(() => {
        if (!cancelled) setError("Google sign-in couldn't load. Check your connection, or turn off blockers for this site, and reload.")
      })
    return () => {
      cancelled = true
    }
  }, [signedIn])

  return (
    <AuthLayout>
      <img src="/assets/logo.png" alt="Sync" className="size-16 rounded-full shadow-[0_10px_40px_rgb(138_92_255/0.5)]" />
      <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight">
        Join <span className="text-lime">Sync Club</span>
      </h1>
      <p className="mt-3 text-mist/70">
        Earn chips every time you play, use them on your next game or at our café, and climb the
        leaderboard.
      </p>

      {savedInviteCode() && (
        <p className="mt-6 rounded-xl border border-lime/30 bg-lime/10 px-4 py-3 text-sm text-lime">
          A friend invited you! Sign up and play your first game, and you both get bonus chips.
        </p>
      )}

      <div className="mt-10 space-y-4">
        <div ref={button} className="flex min-h-11 w-full justify-center" aria-busy={!ready || busy} />
        {!ready && !error && <p className="text-center text-sm text-mist/50">Loading Google sign-in…</p>}
        {busy && <p className="text-center text-sm text-mist/70">Signing you in…</p>}
        {error && <p className="text-sm text-coral" role="alert">{error}</p>}
        <p className="text-center text-xs text-mist/50">
          New here? Your Google account creates your Sync Club account. We only use your name and email.
        </p>
      </div>
    </AuthLayout>
  )
}
