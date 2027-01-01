import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Card, toCard } from '@/components/card';
import { Catalogue } from '@/components/catalogue';
import { Counter } from '@/components/counter';
import { Pic } from '@/components/pic';
import { RoomHero } from '@/components/room-hero';
import { shots } from '@/content/shots';
import { onMenu, shop } from '@/server/catalog';
export const metadata: Metadata = {
  title: 'Ice cream and frozen desserts',
  description:
    'Explore the ice cream counter flavour by flavour: gelato, sorbet, sundaes, milkshakes and ice cream cakes.',
  alternates: { canonical: '/ice-cream' },
};
export default async function IceCream() {
  const { products, categories, collections, settings: s } = await shop(),
    here = products.filter((p) => p.dept === 'ice-cream' && onMenu(p)),
    flavours = here.filter((p) => p.flavour),
    combos = collections.filter((c) => c.kind === 'combination' && c.active),
    favourites = flavours.filter((p) => p.bestseller).slice(0, 4);
  return (
    <div data-room="ice-cream">
      <RoomHero
        room="ice-cream"
        line="Happiness in every scoop"
        title={
          <>
            The Ice Cream <b>Parlour</b>
          </>
        }
        photo={shots.ice}
      >
        <p>Press your nose against the glass. Every flavour in the counter is listed below, with what it is made of.</p>
        <p className="row">
          <a className="btn" href="#flavours">
            Choose a flavour
          </a>
          <a className="link" href="#menu">
            Sundaes, shakes and more
          </a>
        </p>
      </RoomHero>
      <section className="section wrap" id="flavours">
        <div className="head">
          <h2>
            In <b>the counter</b>
          </h2>
          <p>Pick a pan to read about it. Not sure? Start with a mood.</p>
        </div>
        <Counter flavours={flavours} currency={s.currency} locale={s.locale} />
      </section>
      {combos.length > 0 && (
        <section className="section band">
          <div className="wrap">
            <div className="head">
              <h2>
                Two scoops, <b>well matched</b>
              </h2>
              <p>
                Pairs that bring out the best in each other. Order both as single scoops, or ask for them in one cone at
                the shop.
              </p>
            </div>
            <div className="combos">
              {combos.map((c) => (
                <article key={c.slug}>
                  <div className="pair">
                    {c.products.slice(0, 2).map((x) => (
                      <Pic key={x} photo={here.find((p) => p.slug === x)?.photos[0]} sizes="220px" />
                    ))}
                  </div>
                  <h3>{c.name}</h3>
                  <p>{c.blurb}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
      {favourites.length > 0 && (
        <section className="section wrap">
          <div className="head">
            <h2>
              The pans we <b>refill most</b>
            </h2>
          </div>
          <div className="grid">
            {favourites.map((p) => (
              <Card key={p.slug} p={toCard(p)} currency={s.currency} locale={s.locale} />
            ))}
          </div>
        </section>
      )}
      <div className="section tight">
        <div className="wrap">
          <h2 className="solo">
            Everything <b>cold</b>
          </h2>
        </div>
        <Suspense>
          <Catalogue
            heading="Ice cream products"
            products={here.map(toCard)}
            categories={categories.filter((c) => c.dept === 'ice-cream')}
            currency={s.currency}
            locale={s.locale}
          />
        </Suspense>
      </div>
    </div>
  );
}
