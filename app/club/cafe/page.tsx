import { Suspense } from 'react'
import { NeedsProfile } from '@/components/club/ClubApp'
import { Cafe } from '@/components/club/pages/Cafe'

// The café reads ?table= from table QR codes, which needs a Suspense boundary in a static export.
export default function Page() {
  return (
    <NeedsProfile to="order from the café">
      <Suspense>
        <Cafe />
      </Suspense>
    </NeedsProfile>
  )
}
