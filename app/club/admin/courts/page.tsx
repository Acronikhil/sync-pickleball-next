import { RoleOnly } from '@/components/club/ClubApp'
import { AdminVenue } from '@/components/club/pages/AdminVenue'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminVenue />
    </RoleOnly>
  )
}
