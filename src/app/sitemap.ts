import type { MetadataRoute } from 'next';
import { onMenu, shop } from '@/server/catalog';
import { env } from '@/server/env';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, collections } = await shop();
  return [
    ...[
      '',
      '/menu',
      '/bakery',
      '/candy',
      '/ice-cream',
      '/gifts',
      '/custom-cakes',
      '/about',
      '/contact',
      '/legal/allergens',
      '/legal/delivery',
      '/legal/privacy',
      '/legal/terms',
      '/credits',
    ].map((p) => ({ url: env.SITE_URL + p })),
    ...collections.filter((c) => c.active).map((c) => ({ url: `${env.SITE_URL}/collections/${c.slug}` })),
    ...products
      .filter(onMenu)
      .map((p) => ({ url: `${env.SITE_URL}/products/${p.slug}`, images: p.photos.map((x) => env.SITE_URL + x.src) })),
  ];
}
