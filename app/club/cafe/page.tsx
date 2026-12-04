import { Suspense } from 'react'
import { Cafe } from '@/components/club/pages/Cafe'

// The café reads ?table= from table QR codes, which needs a Suspense boundary in a static export.
export default function Page() {
  return (
    <Suspense>
      <Cafe />
    </Suspense>
  )
}
