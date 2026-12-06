'use client'

import { api, post } from '@/lib/club/api'

/**
 * The club as an app on the phone: the service worker (installable, works
 * offline, shows notifications), the "add to home screen" prompt, and
 * notifications through Firebase.
 *
 * Firebase's web settings are public by design (they're in every page that
 * uses it). Without them notifications are simply not offered, and the rest
 * still works.
 */
const FIREBASE = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}
const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY

export const pushConfigured = () => Boolean(FIREBASE.apiKey && FIREBASE.projectId && FIREBASE.appId && FIREBASE.messagingSenderId && VAPID_KEY)

let registration: Promise<ServiceWorkerRegistration | null> | null = null

/** Registers the service worker once per page load. */
export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return Promise.resolve(null)
  registration ??= navigator.serviceWorker.register('/club-sw.js', { scope: '/club/' }).catch(() => null)
  return registration
}

// ---- Add to home screen ------------------------------------------------------------

interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallEvent | null = null
const listeners = new Set<() => void>()

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallEvent
    listeners.forEach((l) => l())
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    localStorage.setItem('club-installed', '1')
    listeners.forEach((l) => l())
  })
}

export function onInstallChange(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Already opened from the home screen. */
export const runningAsApp = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true)

export const isIos = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)

/** The browser can show its own install prompt (Chrome and Edge on Android and desktop). */
export const canPromptInstall = () => deferred !== null

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false
  await deferred.prompt()
  const { outcome } = await deferred.userChoice
  deferred = null
  listeners.forEach((l) => l())
  return outcome === 'accepted'
}

// ---- Notifications ----------------------------------------------------------------------

const TOKEN_KEY = 'club-push-token'

/** Notifications can work in this browser (iPhones need the app added to the home screen first). */
export const pushSupported = () =>
  typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window

export type PushState = 'unavailable' | 'needs-install' | 'blocked' | 'off' | 'on'

export function pushState(): PushState {
  if (!pushConfigured()) return 'unavailable'
  if (!pushSupported()) return isIos() && !runningAsApp() ? 'needs-install' : 'unavailable'
  if (Notification.permission === 'denied') return 'blocked'
  return Notification.permission === 'granted' && localStorage.getItem(TOKEN_KEY) ? 'on' : 'off'
}

function deviceName() {
  const ua = navigator.userAgent
  const os = /android/i.test(ua) ? 'Android' : /iphone|ipad/i.test(ua) ? 'iPhone' : /windows/i.test(ua) ? 'Windows' : /mac/i.test(ua) ? 'Mac' : 'Device'
  const browser = /edg\//i.test(ua) ? 'Edge' : /chrome|crios/i.test(ua) ? 'Chrome' : /safari/i.test(ua) ? 'Safari' : /firefox/i.test(ua) ? 'Firefox' : 'browser'
  return `${os}, ${browser}`
}

async function messaging() {
  const [{ initializeApp, getApps }, m] = await Promise.all([import('firebase/app'), import('firebase/messaging')])
  const app = getApps()[0] ?? initializeApp(FIREBASE)
  return { m, instance: m.getMessaging(app) }
}

/** Asks for permission, gets this device's token and saves it for the member. */
export async function enablePush(): Promise<PushState> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return permission === 'denied' ? 'blocked' : 'off'
  const reg = await registerServiceWorker()
  if (!reg) throw new Error('This browser can’t show notifications.')
  const { m, instance } = await messaging()
  const token = await m.getToken(instance, { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg })
  if (!token) throw new Error('Couldn’t switch notifications on. Please try again.')
  await post('/me/push-tokens', { token, device: deviceName() })
  localStorage.setItem(TOKEN_KEY, token)
  return 'on'
}

/** Stops notifications on this device. */
export async function disablePush(): Promise<PushState> {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    await post('/me/push-tokens/remove', { token }).catch(() => undefined)
    try {
      const { m, instance } = await messaging()
      await m.deleteToken(instance)
    } catch {
      // Already gone.
    }
  }
  localStorage.removeItem(TOKEN_KEY)
  return 'off'
}

/** Keeps the saved token fresh (Firebase can rotate it): re-sends it now and then. */
export async function refreshPush() {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token || !pushConfigured() || !pushSupported() || Notification.permission !== 'granted') return
  const last = Number(localStorage.getItem('club-push-checked') ?? 0)
  if (Date.now() - last < 24 * 3600_000) return
  try {
    const reg = await registerServiceWorker()
    if (!reg) return
    const { m, instance } = await messaging()
    const fresh = await m.getToken(instance, { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg })
    if (fresh && fresh !== token) {
      await post('/me/push-tokens/remove', { token }).catch(() => undefined)
      localStorage.setItem(TOKEN_KEY, fresh)
    }
    await post('/me/push-tokens', { token: fresh ?? token, device: deviceName() })
    localStorage.setItem('club-push-checked', String(Date.now()))
  } catch {
    // Try again another day.
  }
}

/** How many of the member's devices get notifications. */
export const deviceCount = () => api<{ devices: number }>('/me/push-tokens').then((r) => r.devices)
