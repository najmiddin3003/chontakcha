import type { Metadata } from 'next';
import { Empty, Shell } from '@/components/Shell';
import { requireUser } from '@/lib/require-user';

export const metadata: Metadata = { title: 'Biznes paneli' };

export default async function Page() {
  await requireUser('/biznes');
  return <Shell cats={false} footer={false} sheet="narrow"><div className="inner"><h1>Biznes paneli</h1><Empty icon="store" title="Tez orada" text="E’lonlar, narxlar va statistika shu yerdan boshqariladi." /></div></Shell>;
}
