import { RoleOnly } from '@/components/club/ClubApp'
import { AdminCafeInsights } from '@/components/club/pages/AdminCafeInsights'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminCafeInsights />
    </RoleOnly>
  )
}
