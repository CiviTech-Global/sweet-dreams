import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { brand } from '@/content/brand';
import { env } from '@/server/env';
import { body, display, script } from './fonts';
import './styles/base.css';
import './styles/site.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  metadataBase: new URL(env.SITE_URL),
  title: { default: `${brand.name} | ${brand.line}`, template: `%s | ${brand.name}` },
  description: `${brand.description} ${brand.promise}`,
  applicationName: brand.name,
  openGraph: {
    siteName: brand.name,
    type: 'website',
    images: [
      {
        url: '/renders/family.jpg',
        width: 2000,
        height: 1180,
        alt: `${brand.name} boxes, jars and ice cream tubs on a marble counter`,
      },
    ],
  },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: '#f0c7bd' };
export default async function Root({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="en" className={`${display.variable} ${script.variable} ${body.variable}`} suppressHydrationWarning>
      <body>
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }}
          suppressHydrationWarning
        />
        {children}
      </body>
    </html>
  );
}
