import { RoleOnly } from '@/components/club/ClubApp'
import { DeskPacks } from '@/components/club/pages/DeskPacks'

export default function Page() {
  return (
    <RoleOnly roles={['STAFF', 'ADMIN']} area="DESK">
      <DeskPacks />
    </RoleOnly>
  )
}
