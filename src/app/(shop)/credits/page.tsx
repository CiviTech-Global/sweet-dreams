import type { Metadata } from 'next';
import Image from 'next/image';
import list from '@/content/photos.json';
export const metadata: Metadata = {
  title: 'Photo credits',
  description: 'The photographers behind the pictures on this site, with licences and sources.',
  alternates: { canonical: '/credits' },
};
type C = { alt: string; title: string; author: string; license: string; licenseUrl?: string; page: string };
export default function Credits() {
  const all = Object.entries(list as Record<string, C>);
  return (
    <section className="wrap section tight">
      <h1 className="solo">Photo credits</h1>
      <p className="lead">
        These photographs come from Wikimedia Commons under open licences. We cropped and resized them, and adjusted
        nothing else. They are illustrative: none of them shows this shop's own products. The boxes, jars, tubs and
        chocolates in the gift box builder are our own 3D renders.
      </p>
      <ul className="credits">
        {all.map(([k, c]) => (
          <li key={k}>
            <Image src={`/photos/${k}.jpg`} alt="" width={180} height={135} sizes="96px" />
            <span>
              <a href={c.page} rel="noopener">
                {c.title}
              </a>
              <small>
                {c.author} ·{' '}
                {c.licenseUrl ? (
                  <a href={c.licenseUrl} rel="noopener license">
                    {c.license}
                  </a>
                ) : (
                  c.license
                )}
              </small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
