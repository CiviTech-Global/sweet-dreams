import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { toCard } from '@/components/card';
import { Catalogue } from '@/components/catalogue';
import { Pic } from '@/components/pic';
import { RoomHero } from '@/components/room-hero';
import { photo, shots } from '@/content/shots';
import { onMenu, shop } from '@/server/catalog';
export const metadata: Metadata = {
  title: 'Candy and confectionery',
  description:
    'Handmade chocolates, truffles, caramels, jellies, lollipops and fudge, by the piece, the jar or the gift box.',
  alternates: { canonical: '/candy' },
};
export default async function Candy() {
  const { products, categories, settings: s } = await shop(),
    here = products.filter((p) => p.dept === 'candy' && onMenu(p)),
    cats = categories.filter((c) => c.dept === 'candy' && here.some((p) => p.category === c.slug));
  return (
    <div data-room="candy">
      <RoomHero room="candy" line="Little pieces of sweetness" title="The Candy Shop" photo={shots.candy}>
        <p>Open the cabinet. Everything inside is small, shiny and very hard to choose between.</p>
        <p className="row">
          <a className="btn" href="#menu">
            See everything
          </a>
          <Link className="link" href="/gifts#build">
            Fill your own box
          </Link>
        </p>
      </RoomHero>
      <section className="section wrap">
        <div className="head">
          <h2>
            Pick <b>a drawer</b>
          </h2>
        </div>
        <ul className="drawers">
          {cats.map((c) => {
            const p = here.find((x) => x.category === c.slug)!;
            return (
              <li key={c.slug}>
                <Link href={`/candy?type=${c.slug}#menu`}>
                  <Pic
                    photo={p.photos[0] ? { ...p.photos[0], alt: '' } : null}
                    sizes="(max-width: 700px) 46vw, 220px"
                  />
                  <span>{c.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="band section">
        <div className="wrap duo">
          <div className="duo-pic">
            <Pic photo={shots.plumbox} sizes="(max-width: 900px) 92vw, 46vw" />
          </div>
          <div>
            <h2>
              Gifts that <b>rattle a little</b>
            </h2>
            <p className="lead">
              Assorted boxes for birthdays, thank-yous and apologies. Choose a ready-made one, or fill a box piece by
              piece and pick the ribbon.
            </p>
            <div className="row">
              <Link className="btn" href="/gifts">
                See gift collections
              </Link>
              <Link className="link" href="/gifts#build">
                Build a box
              </Link>
            </div>
          </div>
        </div>
      </section>
      <div className="section tight">
        <div className="wrap">
          <h2 className="solo">
            The whole <b>cabinet</b>
          </h2>
        </div>
        <Suspense>
          <Catalogue
            heading="Candy products"
            products={here.map(toCard)}
            categories={categories.filter((c) => c.dept === 'candy')}
            currency={s.currency}
            locale={s.locale}
          />
        </Suspense>
      </div>
      <section className="section wrap duo flip">
        <div>
          <h2>
            Sweets <b>by the hundred</b>
          </h2>
          <p className="lead">
            Party bags, wedding favours, office treats and sweet tables. Tell us how many people and what colours, and
            we will work out the rest with you.
          </p>
          <Link className="btn" href="/custom-cakes?for=Party%20or%20bulk%20order#request">
            Ask about a large order
          </Link>
        </div>
        <div className="duo-pic">
          <Pic photo={photo('page-bulk')} sizes="(max-width: 900px) 92vw, 46vw" />
        </div>
      </section>
    </div>
  );
}
