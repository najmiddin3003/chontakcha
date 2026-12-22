import { json, offerDto, placeDto, pointOf } from '@/lib/api';
import { bearerUser } from '@/lib/auth';
import { favoriteIds, parseSearch, search } from '@/lib/data';

export async function GET(req: Request) {
  const s = parseSearch(Object.fromEntries(new URL(req.url).searchParams));
  const [r, user] = await Promise.all([search(pointOf(req), s), bearerUser(req)]);
  const saved = await favoriteIds(user?.id);
  return json({ total: r.offers.length + r.places.length, offers: r.offers.slice(0, s.n).map((o) => offerDto(o, saved)), places: r.places.slice(0, s.n).map(placeDto) });
}
