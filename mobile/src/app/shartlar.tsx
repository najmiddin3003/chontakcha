import { TERMS } from '@shared/pages'
import { Blocks, Page } from '@/ui/prose'

export default function Terms() {
  return (
    <Page title="Foydalanish shartlari">
      <Blocks items={TERMS} />
    </Page>
  )
}
