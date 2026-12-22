'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { leaveReview } from '@/lib/actions';
import { REVIEW_TAGS } from '@/lib/constants';
import { Star } from './Icon';
import { toast } from './Toaster';

export function ReviewForm({ listingId }: { listingId: string }) {
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [busy, start] = useTransition();
  const router = useRouter();
  return (
    <form className="mt16" onSubmit={(e) => {
      e.preventDefault();
      if (!rating) return toast('Bahoni tanlang');
      start(async () => {
        const r = await leaveReview(listingId, rating, [tags.join(', '), text.trim()].filter(Boolean).join('\n'));
        toast(r.ok ? 'Rahmat! Bahoingiz qo‘shildi.' : r.error);
        if (r.ok) router.push(`/e/${listingId}#izohlar`);
      });
    }}>
      <div className="flex gap8" role="radiogroup" aria-label="Baho">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} yulduz`} style={{ background: 'none', border: 0, padding: 4 }} onClick={() => setRating(n)}><Star on={n <= rating} size={40} /></button>)}</div>
      <div className="chips wrap mt16">{REVIEW_TAGS.map((t) => <button key={t} type="button" aria-pressed={tags.includes(t)} className={`chip sm${tags.includes(t) ? ' on' : ''}`} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{t}</button>)}</div>
      <label className="label" htmlFor="review">Izoh <span className="opt">· ixtiyoriy</span></label>
      <textarea id="review" className="textarea" maxLength={800} value={text} onChange={(e) => setText(e.target.value)} placeholder="Nima yoqdi, nima yoqmadi?" />
      <button type="submit" className="btn btn-primary btn-block mt16" disabled={busy}>Yuborish</button>
    </form>
  );
}
