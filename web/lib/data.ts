import 'server-only';
import { and, asc, between, count, desc, eq, gt, inArray, or, sql } from 'drizzle-orm';
import { cache } from 'react';
import { db, schema } from '@/db';
import { type Point, distanceKm } from './areas';
import { isOpen } from './format';
import { type Verdict, judge, normalize } from './ranking';

const { businesses: B, listings: L, favorites: F, follows: W, reviews: R } = schema;

const RADIUS_KM = 80;
const GRACE_DAYS = 3;

export type Business = typeof B.$inferSelect;
export type Listing = typeof L.$inferSelect;
export type Offer = Listing & Verdict & { biz: Business; km: number; open: boolean };
export type Place = Business & { km: number; open: boolean };

/** Yashirilmagan va obunasi (3 kunlik muhlat bilan) amalda bo'lgan do'kon; namunalar doim ko'rinadi. */
const visible = () => and(
  eq(B.hidden, false),
  or(eq(B.sample, true), gt(B.paidUntil, sql`now() - ${`${GRACE_DAYS} days`}::interval`)),
);

const near = (p: Point) => {
  const dLat = RADIUS_KM / 111;
  const dLng = dLat / Math.cos((p.lat * Math.PI) / 180);
  return and(between(B.lat, p.lat - dLat, p.lat + dLat), between(B.lng, p.lng - dLng, p.lng + dLng));
};

/** Hududdagi barcha ko'rinadigan e'lonlar: masofa, ochiq/yopiq holati va taqqoslash natijasi bilan, yaqinidan boshlab. */
export const getOffers = cache(async (lat: number, lng: number): Promise<Offer[]> => {
  const p = { lat, lng };
  const rows = await db.select().from(L).innerJoin(B, eq(L.businessId, B.id))
    .where(and(eq(L.hidden, false), visible(), near(p))).orderBy(asc(L.position), desc(L.createdAt));
  const items = rows.map((r) => ({ ...r.listings, biz: r.businesses, km: distanceKm(p, r.businesses), open: isOpen(r.businesses.hours) }))
    .filter((o) => o.km <= RADIUS_KM);
  const verdicts = judge(items);
  return items.map((o) => ({ ...o, ...verdicts.get(o.id)! })).sort((a, b) => a.km - b.km);
});

export const getPlaces = cache(async (lat: number, lng: number): Promise<Place[]> => {
  const p = { lat, lng };
  const rows = await db.select().from(B).where(and(visible(), near(p)));
  return rows.map((b) => ({ ...b, km: distanceKm(p, b), open: isOpen(b.hours) })).filter((b) => b.km <= RADIUS_KM).sort((a, b) => a.km - b.km);
});

export const SORTS = { foydali: 'Eng foydali', arzon: 'Eng arzon', yaqin: 'Eng yaqin', yangi: 'Eng yangi', reyting: 'Reyting' } as const;
export type Sort = keyof typeof SORTS;
export type Search = {
  q: string; k: string; tur: '' | 'mahsulot' | 'xizmat' | 'biznes'; saralash: Sort;
  min: number; max: number; km: number; reyting: number; ochiq: boolean; mavjud: boolean; yetkazish: boolean; view: '' | 'xarita'; n: number;
};

export function parseSearch(v: Record<string, string | string[] | undefined>): Search {
  const s = (key: string) => String([v[key]].flat()[0] ?? '').trim();
  const num = (key: string, max: number) => { const n = Number(s(key).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0; };
  const tur = s('tur');
  return {
    q: s('q').slice(0, 80), k: s('k').slice(0, 20),
    tur: tur === 'mahsulot' || tur === 'xizmat' || tur === 'biznes' ? tur : '',
    saralash: s('saralash') in SORTS ? (s('saralash') as Sort) : 'foydali',
    min: num('min', 1e12), max: num('max', 1e12), km: num('km', RADIUS_KM), reyting: num('reyting', 5),
    ochiq: s('ochiq') === '1', mavjud: s('mavjud') === '1', yetkazish: s('yetkazish') === '1',
    view: s('view') === 'xarita' ? 'xarita' : '', n: Math.max(24, Math.min(num('n', 480) || 24, 480)),
  };
}

const matches = (q: string, ...fields: string[]) => {
  const hay = normalize(fields.join(' '));
  return normalize(q).split(' ').every((w) => hay.includes(w));
};

export async function search(p: Point, s: Search) {
  const ratings = s.reyting || s.saralash === 'reyting' ? await getRatings() : new Map<string, Rating>();
  const okBiz = (b: Place | Offer['biz'], km: number, open: boolean) =>
    (!s.km || km <= s.km) && (!s.ochiq || open) && (!s.yetkazish || b.deliveryPrice !== null) && (!s.reyting || (ratings.get(b.id)?.avg ?? 0) >= s.reyting);

  if (s.tur === 'biznes') {
    const places = (await getPlaces(p.lat, p.lng)).filter((b) => okBiz(b, b.km, b.open) && matches(s.q, b.name, b.kind, b.about));
    if (s.saralash === 'reyting') places.sort((a, b) => (ratings.get(b.id)?.avg ?? 0) - (ratings.get(a.id)?.avg ?? 0));
    return { places, offers: [] as Offer[] };
  }
  const type = { mahsulot: 'product', xizmat: 'service', '': '' }[s.tur];
  const offers = (await getOffers(p.lat, p.lng)).filter((o) =>
    (!s.k || o.category === s.k) && (!type || o.type === type) && (!s.min || o.price >= s.min) && (!s.max || o.price <= s.max)
    && (!s.mavjud || o.inStock) && okBiz(o.biz, o.km, o.open) && matches(s.q, o.title, o.biz.name, o.biz.kind));
  const rating = (o: Offer) => ratings.get(o.businessId)?.avg ?? 0;
  // Qidiruvda bir xil mahsulotlar yonma-yon turadi: ko'p do'konda borlari oldinda, ichida eng foydalisi va eng arzoni birinchi.
  const rank = (o: Offer) => (o.best ? 0 : o.cheapest ? 1 : 2);
  const first = new Map<string, number>();
  offers.forEach((o, i) => first.has(o.productKey) || first.set(o.productKey, i));
  if (s.saralash === 'arzon') offers.sort((a, b) => a.price - b.price || a.km - b.km);
  else if (s.saralash === 'yangi') offers.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  else if (s.saralash === 'reyting') offers.sort((a, b) => rating(b) - rating(a));
  else if (s.saralash === 'foydali' && s.q) offers.sort((a, b) => b.offers - a.offers || first.get(a.productKey)! - first.get(b.productKey)! || rank(a) - rank(b) || a.price - b.price);
  return { places: [] as Place[], offers };
}

/** Eng ko'p do'konda uchragan mahsulot bo'yicha taqqoslash kartasi. */
export function comparison(offers: Offer[]) {
  const groups = Map.groupBy(offers.filter((o) => o.inStock), (o) => o.productKey);
  const best = [...groups.values()].sort((a, b) => b.length - a.length)[0];
  return best && best.length > 1 ? [...best].sort((a, b) => a.price - b.price || a.km - b.km) : null;
}

export async function home(p: Point) {
  const [offers, places] = await Promise.all([getOffers(p.lat, p.lng), getPlaces(p.lat, p.lng)]);
  const cheapest = offers.filter((o) => o.cheapest).slice(0, 12);
  const nearest = offers.filter((o) => !o.cheapest).slice(0, 10);
  const pins = [...Map.groupBy([...cheapest, ...offers.filter((o) => !o.cheapest)], (o) => o.businessId).values()].slice(0, 9).map((g) => g[0]);
  return { cheapest, nearest, pins, places: places.slice(0, 8) };
}

export async function getOffer(p: Point, id: string) {
  const offers = await getOffers(p.lat, p.lng);
  const offer = offers.find((o) => o.id === id) ?? await farOffer(p, id);
  if (!offer) return null;
  const same = offers.filter((o) => o.productKey === offer.productKey && o.inStock).sort((a, b) => a.price - b.price || a.km - b.km);
  const similar = offers.filter((o) => o.category === offer.category && o.productKey !== offer.productKey).slice(0, 10);
  return { offer, same, similar };
}

/** To'g'ridan-to'g'ri havola boshqa hududdan ochilganda ham e'lon ko'rinsin. */
async function farOffer(p: Point, id: string): Promise<Offer | null> {
  const [r] = await db.select().from(L).innerJoin(B, eq(L.businessId, B.id)).where(and(eq(L.id, id), eq(L.hidden, false), visible())).limit(1);
  if (!r) return null;
  return { ...r.listings, biz: r.businesses, km: distanceKm(p, r.businesses), open: isOpen(r.businesses.hours), cheapest: false, best: false, offers: 1 };
}

export async function getBusiness(p: Point, id: string) {
  const [b] = await db.select().from(B).where(and(eq(B.id, id), visible())).limit(1);
  if (!b) return null;
  const all = await getOffers(p.lat, p.lng);
  const inArea = all.filter((o) => o.businessId === id);
  const place = { ...b, km: distanceKm(p, b), open: isOpen(b.hours) };
  const offers = inArea.length || place.km <= RADIUS_KM ? inArea
    : (await db.select().from(L).where(and(eq(L.businessId, id), eq(L.hidden, false))))
      .map((l) => ({ ...l, biz: b, km: place.km, open: place.open, cheapest: false, best: false, offers: 1 }));
  const [followers, reviews] = await Promise.all([
    db.select({ n: count() }).from(W).where(eq(W.businessId, id)).then((r) => r[0].n), getReviews({ businessId: id }),
  ]);
  return { place, offers, followers, reviews };
}

export type Rating = { avg: number; n: number };
export const getRatings = cache(async () => {
  const rows = await db.select({ id: R.businessId, avg: sql<number>`avg(${R.rating})::float`, n: count() }).from(R).groupBy(R.businessId);
  return new Map(rows.map((r) => [r.id, { avg: r.avg, n: r.n }]));
});

/** Izohlarda ism qisqartiriladi: "Aziz Rahimov" → "Aziz R." */
export const shortName = (name: string) => {
  const [first, last] = name.trim().split(/\s+/);
  return last ? `${first} ${last[0].toUpperCase()}.` : first;
};

export type Review = { id: string; author: string; rating: number; body: string; reply: string | null; createdAt: Date };
export async function getReviews(by: { businessId: string } | { listingId: string }): Promise<Review[]> {
  const where = 'listingId' in by ? eq(R.listingId, by.listingId) : eq(R.businessId, by.businessId);
  const rows = await db.select({ r: R, name: schema.users.name }).from(R).innerJoin(schema.users, eq(R.userId, schema.users.id))
    .where(where).orderBy(desc(R.createdAt)).limit(100);
  return rows.map(({ r, name }) => ({ id: r.id, author: shortName(name), rating: r.rating, body: r.body, reply: r.reply, createdAt: r.createdAt }));
}

export const favoriteIds = cache(async (userId?: string) =>
  new Set(userId ? (await db.select({ id: F.listingId }).from(F).where(eq(F.userId, userId)).orderBy(desc(F.createdAt))).map((r) => r.id) : []));

export const followedIds = cache(async (userId?: string) =>
  new Set(userId ? (await db.select({ id: W.businessId }).from(W).where(eq(W.userId, userId)).orderBy(desc(W.createdAt))).map((r) => r.id) : []));

export async function savedOf(p: Point, userId: string) {
  const [favs, follows] = await Promise.all([favoriteIds(userId), followedIds(userId)]);
  const offers = (await Promise.all([...favs].slice(0, 200).map((id) => getOffer(p, id)))).flatMap((x) => (x ? [x.offer] : []));
  const rows = follows.size ? await db.select().from(B).where(and(inArray(B.id, [...follows]), visible())) : [];
  return { offers, places: rows.map((b) => ({ ...b, km: distanceKm(p, b), open: isOpen(b.hours) })).sort((a, b) => a.km - b.km) };
}
