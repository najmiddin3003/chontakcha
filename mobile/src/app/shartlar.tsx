import { SUB_TERMS, TERMS } from '@shared/pages'
import { Blocks, Page } from '@/ui/prose'

const items = TERMS.map((b) => ('ul' in b ? { ul: b.ul.filter((x) => x !== SUB_TERMS) } : b))

export default function Terms() {
  return (
    <Page title="Foydalanish shartlari">
      <Blocks items={items} />
    </Page>
  )
}
