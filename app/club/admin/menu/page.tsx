import { RoleOnly } from '@/components/club/ClubApp'
import { AdminCafe } from '@/components/club/pages/AdminCafe'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminCafe />
    </RoleOnly>
  )
}
