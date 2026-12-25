import { RoleOnly } from '@/components/club/ClubApp'
import { AdminExports } from '@/components/club/pages/AdminExports'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminExports />
    </RoleOnly>
  )
}
