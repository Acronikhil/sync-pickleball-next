import { RoleOnly } from '@/components/club/ClubApp'
import { DeskEvents } from '@/components/club/pages/DeskEvents'

export default function Page() {
  return (
    <RoleOnly roles={['STAFF', 'ADMIN']}>
      <DeskEvents />
    </RoleOnly>
  )
}
