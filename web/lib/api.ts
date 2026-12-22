import 'server-only';
import { areaById } from './areas';
import { type User, bearerUser } from './auth';
import type { Offer, Place } from './data';
import { distance, hoursLabel, openLabel } from './format';
import type { Result } from './services';
import { parsePoint } from './viewer';

/** Mobil ilovaga ketadigan ko'rinish. Do'kon egasining ma'lumoti va ichki maydonlar chiqmaydi. */
export const placeDto = (b: Place) => ({
  id: b.id, name: b.name, kind: b.kind, about: b.about, initials: b.initials, color: b.color, phone: b.phone, address: b.address,
  lat: b.lat, lng: b.lng, distance: distance(b.km), open: b.open, openLabel: openLabel(b.hours), hours: hoursLabel(b.hours),
  promo: b.promoText ? { text: b.promoText, until: b.promoUntil } : null,
  delivery: b.deliveryPrice === null ? null : { price: b.deliveryPrice, note: b.deliveryNote }, sample: b.sample,
});

export const offerDto = (o: Offer, saved?: Set<string>) => ({
  id: o.id, title: o.title, type: o.type, category: o.category, price: o.price, unit: o.unit, images: o.images, condition: o.condition,
  inStock: o.inStock, bookable: o.bookable, cheapest: o.cheapest, best: o.best, offers: o.offers, nearerM: o.nearerM, extra: o.extra,
  saved: saved?.has(o.id) ?? false, business: placeDto({ ...o.biz, km: o.km, open: o.open }),
});

export function pointOf(req: Request) {
  const q = new URL(req.url).searchParams;
  const area = areaById(q.get('area') ?? undefined);
  return parsePoint(q.get('loc')) ?? { lat: area.lat, lng: area.lng };
}

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
export const error = (message: string, status: number) => json({ error: message }, status);

/** Kirish talab qiladigan yozuv so'rovi. */
export const mutation = (run: (user: User, body: Record<string, unknown>) => Promise<Result>) => async (req: Request) => {
  const user = await bearerUser(req);
  if (!user) return error('Avval kiring', 401);
  const body = await req.json().catch(() => ({}));
  const r = await run(user, body && typeof body === 'object' ? body : {});
  return r.ok ? json({ ok: true }) : error(r.error, 400);
};
