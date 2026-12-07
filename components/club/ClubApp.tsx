'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { AuthProvider, useAuth } from '@/lib/club/auth'
import { captureInviteLink } from '@/lib/club/referral'
import { ClubShell } from '@/components/club/ClubShell'
import { BallLoader } from '@/components/club/motion'
import { Login } from '@/components/club/pages/Login'
import { Welcome } from '@/components/club/pages/Welcome'
import type { Role } from '@/components/club/nav'
import { ProfileNeeded } from '@/components/club/ProfileNeeded'
import { AppCard } from '@/components/club/AppCard'
import { registerServiceWorker } from '@/lib/club/app'

const laterKey = (id: string) => `sync_profile_later:${id}`

/**
 * Signed out: sign in. Signed in without a full profile: the profile form,
 * which can be skipped (booking and the café then ask for it first).
 * Otherwise: the club.
 */
function Gate({ children }: { children: ReactNode }) {
  const { me } = useAuth()
  const [, setSkipped] = useState(0)
  // Leaving club emails works from the link alone, signed in or not.
  // Pages open to everyone, signed in or not: leaving club emails, and team and party enquiries.
  const path = usePathname() ?? ''
  if (path.startsWith('/club/unsubscribe') || path.startsWith('/club/groups')) return <div className="site-root grain min-h-svh">{children}</div>
  if (me === undefined) {
    return (
      <div className="site-root grid min-h-svh place-items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <BallLoader label="Loading Sync Club" />
      </div>
    )
  }
  if (me === null) return <div className="site-root grain min-h-svh"><Login /></div>
  if (!me.profileComplete && localStorage.getItem(laterKey(me.id)) !== '1') {
    return (
      <div className="site-root grain min-h-svh">
        <Welcome
          me={me}
          onSkip={() => {
            localStorage.setItem(laterKey(me.id), '1')
            setSkipped((n) => n + 1)
          }}
        />
      </div>
    )
  }
  return <ClubShell me={me}>{children}</ClubShell>
}

/** Everything under /club: data cache, sign-in, and the shell. */
export function ClubApp({ children }: { children: ReactNode }) {
  const [queries] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }))
  useEffect(() => {
    captureInviteLink()
    // The club as an app (installable, offline page), signed in or not.
    void registerServiceWorker()
  }, [])
  return (
    <QueryClientProvider client={queries}>
      <AuthProvider>
        <Gate>{children}</Gate>
      </AuthProvider>
    </QueryClientProvider>
  )
}

/** Shows a page only to the roles allowed to use it. */
export function RoleOnly({ roles, area, children }: { roles: Role[]; area?: 'DESK' | 'KITCHEN'; children: ReactNode }) {
  const { me } = useAuth()
  if (me && roles.includes(me.role) && area && me.role === 'STAFF' && !(me.areas ?? []).includes(area)) {
    return (
      <main className="mx-auto max-w-md px-5 pt-16 text-center">
        <h1 className="font-display text-2xl font-extrabold">Not your area</h1>
        <p className="mt-3 text-mist/65">
          You&apos;re set up for {area === 'KITCHEN' ? 'the front desk' : 'the kitchen'}. If you need this too, ask the owner to add it in Team.
        </p>
      </main>
    )
  }
  if (!me || !roles.includes(me.role)) {
    return (
      <main className="mx-auto max-w-md px-5 pt-16 text-center">
        <h1 className="font-display text-2xl font-extrabold">Staff only</h1>
        <p className="mt-3 text-mist/65">This page is for the Sync team. If you work here, ask the owner to give you access.</p>
      </main>
    )
  }
  return <>{children}</>
}

/** Booking and the café need a phone number and birthday first. */
export function NeedsProfile({ to, children }: { to: string; children: ReactNode }) {
  const { me } = useAuth()
  if (me && !me.profileComplete) return <ProfileNeeded to={to} />
  return <>{children}</>
}

/** "Your details": the profile form, back to where you were when saved or cancelled. */
export function EditProfile() {
  const { me } = useAuth()
  const router = useRouter()
  if (!me) return null
  const back = () => (window.history.length > 1 ? router.back() : router.push('/club'))
  return (
    <>
      <Welcome me={me} onDone={back} />
      <div className="mx-auto max-w-md px-5 pb-16">
        <AppCard always />
      </div>
    </>
  )
}
