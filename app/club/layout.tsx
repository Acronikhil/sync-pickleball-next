import type { Metadata, Viewport } from 'next'
import { ClubApp } from '@/components/club/ClubApp'

// Members' pages are personal, so search engines leave them out.
export const metadata: Metadata = {
  title: 'Sync Club | Sync Pickleball',
  description: 'Book courts, earn Dinks and order from the café.',
  robots: { index: false, follow: false },
  // On the phone it installs as its own app (see public/club.webmanifest and club-sw.js).
  manifest: '/club.webmanifest',
  appleWebApp: { capable: true, title: 'Sync Club', statusBarStyle: 'black-translucent' },
  icons: { apple: '/club-icons/apple-touch-icon.png' },
}

export const viewport: Viewport = {
  themeColor: '#0d0820',
  viewportFit: 'cover',
}

export default function ClubLayout({ children }: { children: React.ReactNode }) {
  return <ClubApp>{children}</ClubApp>
}
