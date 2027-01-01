import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Ph } from '@/components/bits';
import { Card, toCard } from '@/components/card';
import { Catalogue } from '@/components/catalogue';
import { RoomHero } from '@/components/room-hero';
import { Specials } from '@/components/specials';
import { shots } from '@/content/shots';
import { onMenu, shop } from '@/server/catalog';
import { shopNow, weekday } from '@/lib/schedule';
export const metadata: Metadata = {
  title: 'Bakery and patisserie',
  description:
    'Artisan bread, croissants, cakes, cookies, tarts and macarons, with ingredients and allergens listed for every one.',
  alternates: { canonical: '/bakery' },
};
export default async function Bakery() {
  const { products, categories, settings: s } = await shop(),
    here = products.filter((p) => p.dept === 'bakery' && onMenu(p)),
    special = here.filter((p) => p.bakeDays.length),
    signature = here.filter((p) => p.signature).slice(0, 3);
  return (
    <div data-room="bakery">
      <RoomHero room="bakery" line="Freshly baked happiness" title="The Bakery" photo={shots.bakery}>
        <p>Bread with a proper crust. Croissants that leave evidence. Cakes for no reason at all.</p>
        <p className="row">
          <a className="btn" href="#menu">
            See everything
          </a>
          <a className="link" href="#today">
            What is baking today
          </a>
        </p>
      </RoomHero>
      <section className="section wrap" id="today">
        <div className="head">
          <h2>
            On the <b>specials tray</b>
          </h2>
          <p>
            Some things are baked only on certain days, so they are always fresh. Pick a day to see its tray.{' '}
            {s.sample && <Ph>sample bake days</Ph>}
          </p>
        </div>
        <Specials
          items={special.map((p) => ({ ...toCard(p), bakeDays: p.bakeDays }))}
          timezone={s.timezone}
          built={weekday(shopNow(s.timezone).date)}
          closed={s.hours.flatMap((h, d) => (h ? [] : [d]))}
          currency={s.currency}
          locale={s.locale}
        />
      </section>
      {signature.length > 0 && (
        <section className="section band">
          <div className="wrap">
            <div className="head">
              <h2>
                The ones <b>we are known for</b>
              </h2>
            </div>
            <div className="grid three">
              {signature.map((p) => (
                <Card key={p.slug} p={toCard(p)} currency={s.currency} locale={s.locale} />
              ))}
            </div>
          </div>
        </section>
      )}
      <div className="section tight">
        <div className="wrap">
          <h2 className="solo">
            Everything <b>from the oven</b>
          </h2>
        </div>
        <Suspense>
          <Catalogue
            heading="Bakery products"
            products={here.map(toCard)}
            categories={categories.filter((c) => c.dept === 'bakery')}
            currency={s.currency}
            locale={s.locale}
          />
        </Suspense>
      </div>
      <section className="wrap section tight">
        <div className="strip">
          <h2>
            Need it to say <b>“Happy birthday, Leo”</b>?
          </h2>
          <p>Most whole cakes can carry a message. For anything bigger, tell us what you have in mind.</p>
          <Link className="btn" href="/custom-cakes">
            Order a custom cake
          </Link>
        </div>
      </section>
    </div>
  );
}
