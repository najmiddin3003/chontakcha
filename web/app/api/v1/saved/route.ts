import { error, json, offerDto, placeDto, pointOf } from '@/lib/api';
import { bearerUser } from '@/lib/auth';
import { favoriteIds, savedOf } from '@/lib/data';

export async function GET(req: Request) {
  const user = await bearerUser(req);
  if (!user) return error('Avval kiring', 401);
  const [r, ids] = await Promise.all([savedOf(pointOf(req), user.id), favoriteIds(user.id)]);
  return json({ offers: r.offers.map((o) => offerDto(o, ids)), places: r.places.map(placeDto) });
}
