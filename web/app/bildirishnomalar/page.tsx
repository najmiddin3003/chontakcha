import type { Metadata } from 'next';
import { Empty, Shell } from '@/components/Shell';
import { requireUser } from '@/lib/require-user';

export const metadata: Metadata = { title: 'Bildirishnomalar' };

export default async function Page() {
  await requireUser('/bildirishnomalar');
  return <Shell cats={false} footer={false} sheet="narrow"><div className="inner"><h1>Bildirishnomalar</h1><Empty icon="bell" title="Tez orada" text="Aksiya va band qilish xabarlari shu yerda bo‘ladi." /></div></Shell>;
}
