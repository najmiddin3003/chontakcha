'use client'
import { useTransition } from 'react'
import { reportReview } from '@/app/_actions/social'
import { Icon } from '../Icon'
import { toast } from './Toaster'

export function ReportReview({ id }: { id: string }) {
  const [pending, start] = useTransition()
  return (
    <button
      type="button"
      className="linkbtn"
      style={{ color: 'var(--muted)' }}
      aria-label="Izoh ustidan shikoyat"
      title="Shikoyat qilish"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await reportReview(id)
          toast(r.ok ? 'Rahmat! Ma’muriyat tekshiradi.' : r.error || 'Xatolik')
        })
      }
    >
      <Icon name="flag" size={16} />
    </button>
  )
}
