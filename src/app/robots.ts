import type { MetadataRoute } from 'next';
import { shop } from '@/server/catalog';
import { env } from '@/server/env';
/** While the site still shows sample content, search engines are asked to stay away. */
export const dynamic = 'force-dynamic';
export default async function robots(): Promise<MetadataRoute.Robots> {
  const { settings } = await shop();
  return settings.sample
    ? { rules: { userAgent: '*', disallow: '/' } }
    : {
        rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/cart', '/checkout', '/order/'] },
        sitemap: `${env.SITE_URL}/sitemap.xml`,
      };
}
