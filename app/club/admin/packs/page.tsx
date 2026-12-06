import { RoleOnly } from '@/components/club/ClubApp'
import { AdminPacks } from '@/components/club/pages/AdminPacks'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminPacks />
    </RoleOnly>
  )
}
