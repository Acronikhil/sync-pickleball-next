import { RoleOnly } from '@/components/club/ClubApp'
import { AdminLeagues } from '@/components/club/pages/AdminLeagues'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminLeagues />
    </RoleOnly>
  )
}
