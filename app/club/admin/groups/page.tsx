import { RoleOnly } from '@/components/club/ClubApp'
import { AdminGroups } from '@/components/club/pages/AdminGroups'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminGroups />
    </RoleOnly>
  )
}
