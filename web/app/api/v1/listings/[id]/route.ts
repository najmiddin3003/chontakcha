import { error, json, offerDto, pointOf } from '@/lib/api';
import { bearerUser } from '@/lib/auth';
import { favoriteIds, getOffer, getReviews } from '@/lib/data';
import { daysAgo } from '@/lib/format';
import { countView } from '@/lib/services';
import { after } from 'next/server';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [r, user] = await Promise.all([getOffer(pointOf(req), id), bearerUser(req)]);
  if (!r) return error('E’lon topilmadi', 404);
  const [saved, reviews] = await Promise.all([favoriteIds(user?.id), getReviews({ listingId: id })]);
  after(() => countView(id, r.offer.businessId));
  const o = r.offer;
  return json({
    listing: { ...offerDto(o, saved), description: o.description, attributes: o.attributes, views: o.views, createdAt: o.createdAt, priceConfirmed: daysAgo(o.priceConfirmedAt) },
    same: r.same.map((x) => offerDto(x, saved)), similar: r.similar.map((x) => offerDto(x, saved)), reviews,
  });
}
