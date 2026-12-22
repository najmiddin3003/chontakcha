import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ReviewForm } from '@/components/ReviewForm';
import { Shell } from '@/components/Shell';
import { getOffer } from '@/lib/data';
import { requireUser } from '@/lib/require-user';
import { getViewer } from '@/lib/viewer';

export const metadata: Metadata = { title: 'Baho qoldirish' };

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await getOffer((await getViewer()).point, id);
  if (!r || r.offer.biz.sample) notFound();
  await requireUser(`/baho/${id}`);
  return <Shell cats={false} footer={false} sheet="narrow2"><div className="inner"><h1>Baho qoldirish</h1><p className="page-sub">{r.offer.title} · {r.offer.biz.name}</p><ReviewForm listingId={id} /></div></Shell>;
}
