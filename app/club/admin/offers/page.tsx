import { RoleOnly } from '@/components/club/ClubApp'
import { AdminOffers } from '@/components/club/pages/AdminOffers'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminOffers />
    </RoleOnly>
  )
}
