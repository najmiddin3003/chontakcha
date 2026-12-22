import { json, offerDto, placeDto, pointOf } from '@/lib/api';
import { bearerUser } from '@/lib/auth';
import { favoriteIds, home } from '@/lib/data';

export async function GET(req: Request) {
  const [h, user] = await Promise.all([home(pointOf(req)), bearerUser(req)]);
  const saved = await favoriteIds(user?.id);
  return json({ cheapest: h.cheapest.map((o) => offerDto(o, saved)), nearest: h.nearest.map((o) => offerDto(o, saved)), places: h.places.map(placeDto) });
}
