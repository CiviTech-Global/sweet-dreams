import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Json } from '@/components/bits';
import { Buy } from '@/components/buy';
import { BoxBuilder } from '@/components/box-builder';
import { Card, gone, toCard } from '@/components/card';
import { Pic } from '@/components/pic';
import { brand } from '@/content/brand';
import { DAYS, fromPrice, rooms } from '@/lib/shop';
import { onMenu, shop } from '@/server/catalog';
import { env } from '@/server/env';
type P = { params: Promise<{ slug: string }> };
const find = async (slug: string) => {
  const s = await shop(),
    p = s.products.find((x) => x.slug === slug && onMenu(x));
  return { ...s, p };
};
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { p } = await find((await params).slug);
  return p
    ? {
        title: p.name,
        description: p.short,
        alternates: { canonical: `/products/${p.slug}` },
        openGraph: { title: p.name, description: p.short, images: p.photos.map((x) => ({ url: x.src, alt: x.alt })) },
      }
    : {};
}
export default async function ProductPage({ params }: P) {
  const { p, products, categories, settings: s } = await find((await params).slug);
  if (!p) notFound();
  const cat = categories.find((c) => c.slug === p.category),
    related = products
      .filter((x) => x.slug !== p.slug && onMenu(x))
      .map((x) => ({
        x,
        n:
          (x.category === p.category ? 3 : 0) +
          (x.dept === p.dept ? 2 : 0) +
          (x.bestseller ? 1 : 0) +
          x.notes.filter((t) => p.notes.includes(t)).length,
      }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 4)
      .map((r) => r.x),
    box = p.options.some((o) => o.kind === 'assortment');
  const facts = [
    gone(p)
      ? 'Sold out for now'
      : p.leadDays
        ? `Made to order, ready in ${p.leadDays} ${p.leadDays === 1 ? 'day' : 'days'}`
        : p.availability === 'preorder'
          ? 'Available to pre-order'
          : p.stock !== null && p.stock <= 5
            ? `Only ${p.stock} left`
            : 'Available now',
    p.bakeDays.length ? `Baked on ${p.bakeDays.map((d) => `${DAYS[d]}s`).join(', ')}` : '',
    p.pickupOnly ? 'Collection only, so it reaches you cold' : '',
  ].filter(Boolean);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.description,
    category: cat?.name,
    image: p.photos.map((x) => env.SITE_URL + x.src),
    brand: { '@type': 'Brand', name: brand.name },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: s.currency,
      lowPrice: (fromPrice(p.variants) / 100).toFixed(2),
      highPrice: (Math.max(...p.variants.map((v) => v.price)) / 100).toFixed(2),
      offerCount: p.variants.length,
      availability: `https://schema.org/${gone(p) ? 'OutOfStock' : p.availability === 'preorder' ? 'PreOrder' : 'InStock'}`,
    },
  };
  const crumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      [rooms[p.dept].nav, rooms[p.dept].path],
      [p.name, `/products/${p.slug}`],
    ].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: env.SITE_URL + path })),
  };
  return (
    <div data-room={p.dept}>
      <div className="wrap product">
        <nav aria-label="Breadcrumb" className="crumbs">
          <Link href={rooms[p.dept].path}>{rooms[p.dept].nav}</Link>
          <span aria-hidden="true">/</span>
          {cat && <Link href={`${rooms[p.dept].path}?type=${cat.slug}#menu`}>{cat.name}</Link>}
        </nav>
        <div className="product-pics">
          <div className="frame">
            <Pic photo={p.photos[0]} sizes="(max-width: 900px) 92vw, 50vw" first quality={85} />
          </div>
          {p.photos.length > 1 && (
            <div className="more-pics">
              {p.photos.slice(1).map((x) => (
                <Pic key={x.src} photo={x} sizes="(max-width: 900px) 46vw, 24vw" />
              ))}
            </div>
          )}
          <p className="small quiet">
            Photographs are illustrative. Yours is made by hand and may look a little different.
          </p>
        </div>
        <div className="product-info">
          <h1>{p.name}</h1>
          {p.dietary.length > 0 && (
            <p className="row">
              {p.dietary.map((d) => (
                <span className="tag room" key={d.label}>
                  {d.label}
                </span>
              ))}
            </p>
          )}
          <p className="lead">{p.description}</p>
          <ul className="facts">
            {facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          {box ? (
            <a className="btn" href="#fill-box">
              Fill your box
            </a>
          ) : (
            <Buy p={p} currency={s.currency} locale={s.locale} />
          )}
          <div className="label-card">
            <h2>What is in it</h2>
            <dl>
              <div>
                <dt>Ingredients</dt>
                <dd>{p.ingredients || 'Please ask us.'}</dd>
              </div>
              <div>
                <dt>Allergens</dt>
                <dd>
                  {p.allergens.length ? (
                    <strong>Contains {p.allergens.join(', ').toLowerCase()}.</strong>
                  ) : (
                    'None are recorded for this product. Please ask before you buy.'
                  )}{' '}
                  Made in a kitchen that handles gluten, milk, eggs, nuts, peanuts, soya and sesame, so traces are
                  always possible.
                </dd>
              </div>
            </dl>
            {s.sample && (
              <p className="small">
                <span className="ph">[Sample recipe: confirm ingredients and allergens before launch]</span>
              </p>
            )}
            <Link className="link" href="/legal/allergens">
              About allergens
            </Link>
          </div>
        </div>
      </div>
      {box && (
        <section className="wrap section tight" id="fill-box">
          <BoxBuilder p={p} currency={s.currency} locale={s.locale} />
        </section>
      )}
      <section className="wrap section">
        <div className="head">
          <h2>
            Goes well <b>with</b>
          </h2>
        </div>
        <div className="grid">
          {related.map((x) => (
            <Card key={x.slug} p={toCard(x)} currency={s.currency} locale={s.locale} />
          ))}
        </div>
      </section>
      {!s.sample && <Json data={ld} />}
      <Json data={crumbs} />
    </div>
  );
}
