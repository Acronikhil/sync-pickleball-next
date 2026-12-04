import type { Metadata } from 'next'
import { ClubApp } from '@/components/club/ClubApp'

// Members' pages are personal, so search engines leave them out.
export const metadata: Metadata = {
  title: 'Sync Club | Sync Pickleball',
  description: 'Book courts, earn Sync Chips and order from the café.',
  robots: { index: false, follow: false },
}

export default function ClubLayout({ children }: { children: React.ReactNode }) {
  return <ClubApp>{children}</ClubApp>
}
