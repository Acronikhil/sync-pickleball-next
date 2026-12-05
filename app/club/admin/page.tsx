import { RoleOnly } from '@/components/club/ClubApp'
import { AdminOverview } from '@/components/club/pages/AdminOverview'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminOverview />
    </RoleOnly>
  )
}
