import type { Metadata } from 'next';
import { SearchTop } from '@/components/Filters';
import { ResultsMap } from '@/components/Maps';
import { Shell } from '@/components/Shell';
import { parseSearch, search } from '@/lib/data';
import { toMapItems } from '@/lib/map-items';
import { getViewer } from '@/lib/viewer';

export const metadata: Metadata = { title: 'Xarita', description: 'Yaqin do‘konlar narxlari xaritada.' };

export default async function MapPage() {
  const v = await getViewer();
  const s = parseSearch({ view: 'xarita', saralash: 'yaqin' });
  const { offers } = await search(v.point, s);
  return (
    <Shell app="map-page" sheet="mapmode" cats={false} footer={false} tab="map" top={<SearchTop s={{ ...s, saralash: 'foydali' }} />}>
      <div className="only-d mb16"><h1 style={{ fontSize: 26 }}>Xarita — {v.me ? 'joylashuvingiz' : v.area.label}</h1><p className="muted mt4">Belgidagi narx — shu do‘kondagi eng arzon e’lon. Yashil — shu mahsulotning eng arzon narxi.</p></div>
      <ResultsMap items={toMapItems(offers)} center={v.point} me={v.me} />
    </Shell>
  );
}
