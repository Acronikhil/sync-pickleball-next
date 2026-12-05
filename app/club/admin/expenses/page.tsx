import { RoleOnly } from '@/components/club/ClubApp'
import { AdminExpenses } from '@/components/club/pages/AdminExpenses'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminExpenses />
    </RoleOnly>
  )
}
