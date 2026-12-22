import type { Metadata } from 'next';
import Link from 'next/link';
import { OfferCard, PlaceCard } from '@/components/Cards';
import { Empty, Shell } from '@/components/Shell';
import { favoriteIds, savedOf } from '@/lib/data';
import { requireUser } from '@/lib/require-user';
import { getViewer } from '@/lib/viewer';

export const metadata: Metadata = { title: 'Saqlanganlar' };

export default async function SavedPage() {
  const user = await requireUser('/saqlanganlar');
  const [{ offers, places }, ids] = await Promise.all([savedOf((await getViewer()).point, user.id), favoriteIds(user.id)]);
  return (
    <Shell>
      <h1 className="mb16">Saqlanganlar</h1>
      {offers.length ? <div className="pgrid">{offers.map((o) => <OfferCard key={o.id} o={o} saved={{ ids, authed: true }} />)}</div>
        : <Empty icon="heart" title="Hali saqlangan e’lon yo‘q" text="Yoqqan e’londagi yurakchani bosing — shu yerda turadi."><Link className="btn btn-primary" href="/qidiruv">E’lonlarni ko‘rish</Link></Empty>}
      {places.length > 0 && <section className="sec"><h2 className="mb12">Kuzatayotgan do‘konlar</h2><div className="gridauto">{places.map((b) => <PlaceCard key={b.id} b={b} />)}</div></section>}
    </Shell>
  );
}
