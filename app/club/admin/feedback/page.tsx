import { RoleOnly } from '@/components/club/ClubApp'
import { AdminFeedback } from '@/components/club/pages/AdminFeedback'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminFeedback />
    </RoleOnly>
  )
}
