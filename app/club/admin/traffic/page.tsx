import { RoleOnly } from '@/components/club/ClubApp'
import { AdminTraffic } from '@/components/club/pages/AdminTraffic'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminTraffic />
    </RoleOnly>
  )
}
