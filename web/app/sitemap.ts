import type { MetadataRoute } from 'next'
import { q } from '@/lib/db'
import { BIZ_VISIBLE, VISIBLE } from '@/lib/listings'
import { appUrl } from '@/lib/url'

export const dynamic = 'force-dynamic'

/** Qidiruv tizimlari uchun: haqiqiy (namuna bo‘lmagan) e’lon va bizneslar. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl()
  const [ls, bs] = await Promise.all([
    q<{ id: string; updated_at: Date }>(`select l.id, l.updated_at from listings l join businesses b on b.id = l.business_id where ${VISIBLE} and not l.is_sample order by l.updated_at desc limit 20000`),
    q<{ id: string }>(`select b.id from businesses b where ${BIZ_VISIBLE} and not b.is_sample limit 5000`),
  ])
  return [
    ...['/', '/xarita', '/yordam', '/haqida', '/maxfiylik', '/shartlar'].map((p) => ({ url: base + p })),
    ...bs.map((b) => ({ url: `${base}/b/${b.id}` })),
    ...ls.map((l) => ({ url: `${base}/e/${l.id}`, lastModified: new Date(l.updated_at) })),
  ]
}
