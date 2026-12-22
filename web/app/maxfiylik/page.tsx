import type { Metadata } from 'next'
import { Blocks, StaticPage } from '@/components/StaticPage'
import { PRIVACY } from '@/lib/pages'

export const metadata: Metadata = { title: 'Maxfiylik siyosati' }

export default function PrivacyPage() {
  return (
    <StaticPage title="Maxfiylik siyosati">
      <Blocks items={PRIVACY} />
    </StaticPage>
  )
}
