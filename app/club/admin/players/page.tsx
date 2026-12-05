import { RoleOnly } from '@/components/club/ClubApp'
import { AdminPlayers } from '@/components/club/pages/AdminPlayers'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminPlayers />
    </RoleOnly>
  )
}
