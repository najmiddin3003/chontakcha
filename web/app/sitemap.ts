import type { MetadataRoute } from 'next';
import { AREAS } from '@/lib/areas';
import { getOffers } from '@/lib/data';

export const dynamic = 'force-dynamic';

/** Namuna e'lonlar qidiruv tizimlariga berilmaydi. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.SITE_URL ?? '';
  const offers = (await getOffers(AREAS[0].lat, AREAS[0].lng)).filter((o) => !o.biz.sample);
  const pages = ['', '/qidiruv', '/xarita', '/biznes/obuna', '/yordam', '/maxfiylik', '/shartlar'];
  return [
    ...pages.map((p) => ({ url: site + p })),
    ...[...new Set(offers.map((o) => o.businessId))].map((id) => ({ url: `${site}/b/${id}` })),
    ...offers.map((o) => ({ url: `${site}/e/${o.id}`, lastModified: o.priceConfirmedAt })),
  ];
}
