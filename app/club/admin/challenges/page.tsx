import { RoleOnly } from '@/components/club/ClubApp'
import { AdminChallenges } from '@/components/club/pages/AdminChallenges'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminChallenges />
    </RoleOnly>
  )
}
