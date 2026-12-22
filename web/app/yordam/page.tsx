import type { Metadata } from 'next'
import Link from 'next/link'
import { StaticPage } from '@/components/StaticPage'
import { HELP } from '@/lib/pages'

export const metadata: Metadata = { title: 'Yordam' }

export default function HelpPage() {
  return (
    <StaticPage title="Yordam">
      {HELP.map(({ q, a }) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
      <h2>Savolingiz qoldimi?</h2>
      <p>
        Telegram botimizga yozing yoki <Link href="/xabarlar" className="link">xabarlar</Link> bo‘limidan sotuvchiga murojaat qiling.
      </p>
    </StaticPage>
  )
}
