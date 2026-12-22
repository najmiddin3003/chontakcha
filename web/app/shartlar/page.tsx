import type { Metadata } from 'next'
import { Blocks, StaticPage } from '@/components/StaticPage'
import { TERMS } from '@/lib/pages'

export const metadata: Metadata = { title: 'Foydalanish shartlari' }

export default function TermsPage() {
  return (
    <StaticPage title="Foydalanish shartlari">
      <Blocks items={TERMS} />
    </StaticPage>
  )
}
