import { RoleOnly } from '@/components/club/ClubApp'
import { AdminActivity } from '@/components/club/pages/AdminActivity'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminActivity />
    </RoleOnly>
  )
}
