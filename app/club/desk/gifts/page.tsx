import { RoleOnly } from '@/components/club/ClubApp'
import { DeskGifts } from '@/components/club/pages/DeskGifts'

export default function Page() {
  return (
    <RoleOnly roles={['STAFF', 'ADMIN']} area="DESK">
      <DeskGifts />
    </RoleOnly>
  )
}
