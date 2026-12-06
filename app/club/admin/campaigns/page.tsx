import { RoleOnly } from '@/components/club/ClubApp'
import { AdminCampaigns } from '@/components/club/pages/AdminCampaigns'

export default function Page() {
  return (
    <RoleOnly roles={['ADMIN']}>
      <AdminCampaigns />
    </RoleOnly>
  )
}
