import { error, json, offerDto, placeDto, pointOf } from '@/lib/api';
import { bearerUser } from '@/lib/auth';
import { favoriteIds, followedIds, getBusiness } from '@/lib/data';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [r, user] = await Promise.all([getBusiness(pointOf(req), id), bearerUser(req)]);
  if (!r) return error('Do‘kon topilmadi', 404);
  const [saved, followed] = await Promise.all([favoriteIds(user?.id), followedIds(user?.id)]);
  return json({ business: placeDto(r.place), following: followed.has(id), followers: r.followers, offers: r.offers.map((o) => offerDto(o, saved)), reviews: r.reviews });
}
