import type { Metadata } from 'next';
import { Empty, Shell } from '@/components/Shell';
import { requireUser } from '@/lib/require-user';

export const metadata: Metadata = { title: 'Xabarlar' };

export default async function Page() {
  await requireUser('/xabarlar');
  return <Shell cats={false} footer={false} sheet="narrow" tab="chat"><div className="inner"><h1>Xabarlar</h1><Empty icon="chat" title="Tez orada" text="Sotuvchilar bilan yozishmalar shu yerda bo‘ladi." /></div></Shell>;
}
