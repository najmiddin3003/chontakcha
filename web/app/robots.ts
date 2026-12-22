import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: ['/', '/biznes/obuna'], disallow: ['/api/', '/admin', '/biznes', '/profil', '/xabarlar', '/bildirishnomalar', '/saqlanganlar', '/kirish', '/baho'] },
    sitemap: `${process.env.SITE_URL ?? ''}/sitemap.xml`,
  };
}
