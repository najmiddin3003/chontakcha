import type { Metadata } from 'next';
import { Empty, Shell } from '@/components/Shell';
import { requireUser } from '@/lib/require-user';

export const metadata: Metadata = { title: 'Yangi e’lon' };

export default async function Page() {
  await requireUser('/biznes/elon/yangi');
  return <Shell cats={false} footer={false} sheet="narrow"><div className="inner"><h1>Yangi e’lon</h1><Empty icon="plus" title="Tez orada" text="E’lon joylash imkoniyati tayyorlanmoqda." /></div></Shell>;
}
