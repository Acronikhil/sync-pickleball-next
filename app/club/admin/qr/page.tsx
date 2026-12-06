import { RoleOnly } from '@/components/club/ClubApp'
import { AdminQr } from '@/components/club/pages/AdminQr'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminQr />
    </RoleOnly>
  )
}
