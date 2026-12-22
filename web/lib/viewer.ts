import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { type Point, areaById } from './areas';
import { currentUser } from './auth';

export function parsePoint(s?: string | null): Point | null {
  const m = s?.match(/^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/);
  if (!m) return null;
  const [lat, lng] = [Number(m[1]), Number(m[2])];
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

/** Sahifani ochgan odam: kim va qayerdan masofa hisoblanadi. */
export const getViewer = cache(async () => {
  const jar = await cookies();
  const area = areaById(jar.get('ch_area')?.value);
  const me = parsePoint(jar.get('ch_loc')?.value);
  return { user: await currentUser(), area, me, point: me ?? { lat: area.lat, lng: area.lng }, isNew: !jar.has('ch_area') };
});
export type Viewer = Awaited<ReturnType<typeof getViewer>>;
