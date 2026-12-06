import { RoleOnly } from '@/components/club/ClubApp'
import { Kitchen } from '@/components/club/pages/Kitchen'

export default function Page() {
  return (
    <RoleOnly roles={['STAFF', 'ADMIN']} area="KITCHEN">
      <Kitchen />
    </RoleOnly>
  )
}
