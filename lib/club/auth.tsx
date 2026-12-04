'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, post, refreshSession, setAccessToken, type Me, type SignedIn } from './api'

interface AuthState {
  /** undefined while we check for an existing session on load. */
  me: Me | null | undefined
  signedIn: (result: SignedIn) => void
  setMe: (me: Me) => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined)

  // On load, a refresh cookie from a previous visit signs the player straight back in.
  useEffect(() => {
    refreshSession().then(async (ok) => {
      setMe(ok ? await api<Me>('/me').catch(() => null) : null)
    })
  }, [])

  const signedIn = useCallback((result: SignedIn) => {
    setAccessToken(result.accessToken)
    setMe(result.user)
  }, [])

  const signOut = useCallback(async () => {
    await post('/auth/logout').catch(() => {})
    setAccessToken(null)
    setMe(null)
  }, [])

  return <AuthContext.Provider value={{ me, signedIn, setMe, signOut }}>{children}</AuthContext.Provider>
}

// The hook lives next to its provider on purpose.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth needs <AuthProvider>')
  return ctx
}
