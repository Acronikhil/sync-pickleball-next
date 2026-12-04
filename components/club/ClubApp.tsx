'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { AuthProvider, useAuth } from '@/lib/club/auth'
import { captureInviteLink } from '@/lib/club/referral'
import { ClubShell } from '@/components/club/ClubShell'
import { Login } from '@/components/club/pages/Login'
import { Welcome } from '@/components/club/pages/Welcome'
import type { Role } from '@/components/club/nav'

function Gate({ children }: { children: ReactNode }) {
  const { me } = useAuth()
  if (me === undefined) {
    return (
      <div className="site-root grid min-h-svh place-items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/logo.png" alt="Loading Sync Club" className="size-14 animate-pulse rounded-full" />
      </div>
    )
  }
  if (me === null) return <div className="site-root grain min-h-svh"><Login /></div>
  if (!me.profileComplete) return <div className="site-root grain min-h-svh"><Welcome me={me} /></div>
  return <ClubShell me={me}>{children}</ClubShell>
}

/** Everything under /club: data cache, sign-in, and the shell. */
export function ClubApp({ children }: { children: ReactNode }) {
  const [queries] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }))
  useEffect(() => captureInviteLink(), [])
  return (
    <QueryClientProvider client={queries}>
      <AuthProvider>
        <Gate>{children}</Gate>
      </AuthProvider>
    </QueryClientProvider>
  )
}

/** Shows a page only to the roles allowed to use it. */
export function RoleOnly({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { me } = useAuth()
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
