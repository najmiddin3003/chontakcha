'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import type { Point } from '@/lib/areas';
import { distance, money, shortMoney } from '@/lib/format';
import { Icon } from './Icon';
import type { MapProps, Pin } from './LeafletMap';

const Leaflet = dynamic(() => import('./LeafletMap'), { ssr: false, loading: () => <div className="skel" style={{ position: 'absolute', inset: 0, borderRadius: 0 }} /> });
export const MapView = (p: MapProps) => <div className="mapbox" style={{ position: 'absolute', inset: 0 }}><Leaflet {...p} /></div>;

export function HeroMap({ pins, center, me }: { pins: Pin[]; center: Point; me: Point | null }) {
  const router = useRouter();
  return <MapView pins={pins} center={center} me={me} zoom={14} still fit onPin={(id) => router.push(`/e/${id}`)} />;
}

export type MapItem = Point & { id: string; bizId: string; biz: string; title: string; price: number; unit: string; image?: string; km: number; open: boolean; cheapest: boolean };

export function ResultsMap({ items, center, me, listHref }: { items: MapItem[]; center: Point; me: Point | null; listHref?: string }) {
  const [biz, setBiz] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const groups = useMemo(() => Map.groupBy(items, (i) => i.bizId), [items]);
  const pins = useMemo(() => [...groups].map(([id, g]): Pin => {
    const low = g.reduce((a, b) => (b.price < a.price ? b : a));
    return { id, lat: low.lat, lng: low.lng, label: shortMoney(low.price, low.unit) + (g.length > 1 ? ` +${g.length - 1}` : ''), cheap: g.some((i) => i.cheapest), title: low.biz, active: id === (hover ?? biz) };
  }), [groups, biz, hover]);
  const shown = (biz && groups.get(biz)) || items;
  return (
    <div className="map-layout">
      <div className="map-sheet">
        {listHref && (
          <div className="flex center between mb8 only-m" style={{ pointerEvents: 'auto' }}>
            <span className="tag white">{items.length} ta natija</span>
            <Link href={listHref} className="btn btn-white btn-sm" style={{ boxShadow: 'var(--shadow)' }}><Icon name="list" size={18} /> Ro‘yxat</Link>
          </div>
        )}
        {biz && groups.has(biz) && <div className="mb8" style={{ pointerEvents: 'auto' }}><button type="button" className="chip on sm" onClick={() => setBiz(null)} aria-label="Barcha natijalarni ko‘rsatish">{shown[0].biz} <Icon name="x" size={14} /></button></div>}
        <div className="map-strip">
          {shown.slice(0, 60).map((i) => (
            <Link key={i.id} href={`/e/${i.id}`} className="map-card" onMouseEnter={() => setHover(i.bizId)} onMouseLeave={() => setHover(null)}>
              <span className="ph">{i.image && <img src={i.image} alt="" loading="lazy" />}</span>
              <span className="grow" style={{ minWidth: 0 }}>
                <span className="b ellipsis" style={{ display: 'block' }}>{i.title}</span>
                <span className={`xb${i.cheapest ? ' green' : ''}`} style={{ display: 'block', fontSize: 17 }}>{money(i.price)} <small className="muted" style={{ fontWeight: 600 }}>{i.unit}</small></span>
                <span className="small muted ellipsis" style={{ display: 'block' }}>{distance(i.km)} · {i.biz} · <span className={i.open ? 'green b' : ''}>{i.open ? 'Ochiq' : 'Yopiq'}</span></span>
              </span>
            </Link>
          ))}
          {!items.length && <div className="map-card">Bu hududda natija yo‘q</div>}
        </div>
      </div>
      <div className="map-full mapbox" style={{ borderRadius: 0, border: 0 }}><MapView pins={pins} center={center} me={me} fit onPin={(id) => setBiz((b) => (b === id ? null : id))} /></div>
    </div>
  );
}
