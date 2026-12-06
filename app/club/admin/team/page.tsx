import { RoleOnly } from '@/components/club/ClubApp'
import { AdminTeam } from '@/components/club/pages/AdminTeam'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminTeam />
    </RoleOnly>
  )
}
