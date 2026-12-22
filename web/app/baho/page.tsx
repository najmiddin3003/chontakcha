import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { reviewTarget } from '@/lib/queries'
import { requireUser } from '@/lib/session'
import { shortName } from '@/lib/format'
import { Shell, TopBack } from '@/components/shell'
import { Note } from '@/components/ui'
import { ReviewForm } from '@/components/client/ReviewForm'

export const metadata: Metadata = { title: 'Baho qoldirish', robots: { index: false } }

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ l?: string; b?: string; bk?: string }> }) {
  const sp = await searchParams
  const u = await requireUser('/baho?' + new URLSearchParams(sp as Record<string, string>).toString())
  const t = await reviewTarget(u.id, sp.l, sp.b)
  if (!t) notFound()
  const { biz, listings, initialListing, existing } = t
  return (
    <Shell top={<TopBack fallback={sp.l ? `/e/${sp.l}` : `/b/${biz.id}`} close />} nav={null} sheet="nonav narrow2">
      <div className="inner">
        <h1>Baho qoldirish</h1>
        <p className="page-sub mb16">{biz.name}</p>
        {biz.is_sample ? (
          <Note tone="amber">Namuna biznesga baho qo‘yib bo‘lmaydi.</Note>
        ) : biz.owner_id === u.id ? (
          <Note tone="amber">O‘z biznesingizga baho qo‘ya olmaysiz.</Note>
        ) : (
          <ReviewForm listings={listings} initialListing={initialListing} bookingId={sp.bk} userName={shortName(u.name)} initial={existing} />
        )}
      </div>
    </Shell>
  )
}
