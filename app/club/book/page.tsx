import { NeedsProfile } from '@/components/club/ClubApp'
import { Book } from '@/components/club/pages/Book'

export default function Page() {
  return (
    <NeedsProfile to="book a court">
      <Book />
    </NeedsProfile>
  )
}
