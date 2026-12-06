import { RoleOnly } from '@/components/club/ClubApp'
import { Desk } from '@/components/club/pages/Desk'

export default function Page() {
  return (
    <RoleOnly roles={['STAFF', 'ADMIN']} area="DESK">
      <Desk />
    </RoleOnly>
  )
}
