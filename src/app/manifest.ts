import type { MetadataRoute } from 'next';
import { brand } from '@/content/brand';
import { base } from '@/lib/preview';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand.name,
    short_name: brand.name,
    description: brand.description,
    start_url: `${base}/`,
    display: 'standalone',
    background_color: '#fbf3e6',
    theme_color: '#f0c7bd',
    icons: [{ src: `${base}/brand/icon-512.png`, sizes: '512x512', type: 'image/png' }],
  };
}
