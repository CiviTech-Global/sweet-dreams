import type { Metadata } from 'next';
import Link from 'next/link';
import { BoxBuilder } from '@/components/box-builder';
import { Card, toCard } from '@/components/card';
import { Pic } from '@/components/pic';
import { shots } from '@/content/shots';
import { onMenu, shop } from '@/server/catalog';
export const metadata: Metadata = {
  title: 'Gift collections',
  description: 'Ribboned boxes, jars and hampers, or a chocolate box you fill yourself piece by piece.',
  alternates: { canonical: '/gifts' },
};
export default async function Gifts() {
  const { products, collections, settings: s } = await shop(),
    box = products.find((p) => onMenu(p) && p.options.some((o) => o.kind === 'assortment')),
    sets = collections.filter((c) => c.active && c.kind === 'gift');
  return (
    <div data-room="candy">
      <section className="gift-hero">
        <Pic photo={shots.family} sizes="100vw" first quality={85} />
        <div className="wrap">
          <h1>
            Something sweet, <b>tied with a bow</b>
          </h1>
        </div>
      </section>
      {box && (
        <section className="section wrap" id="build">
          <div className="head">
            <h2>
              Fill <b>your own box</b>
            </h2>
            <p>Tap a chocolate to put it in the box. Tap it again in the box to take it out.</p>
          </div>
          <BoxBuilder p={box} currency={s.currency} locale={s.locale} />
        </section>
      )}
      {sets.map((c, i) => {
        const list = products.filter((p) => c.products.includes(p.slug) && onMenu(p));
        return list.length ? (
          <section key={c.slug} className={`section ${i % 2 ? '' : 'band'}`}>
            <div className="wrap">
              <div className="head">
                <h2>{c.name}</h2>
                <p>{c.blurb}</p>
              </div>
              <div className="grid">
                {list.map((p) => (
                  <Card key={p.slug} p={toCard(p)} currency={s.currency} locale={s.locale} />
                ))}
              </div>
            </div>
          </section>
        ) : null;
      })}
      <section className="section wrap duo">
        <div className="duo-pic">
          <Pic photo={shots.bags} sizes="(max-width: 900px) 92vw, 46vw" />
        </div>
        <div>
          <h2>
            Your colours, <b>your card</b>
          </h2>
          <p className="lead">
            For weddings, teams and big families we can match ribbons, print cards and pack each box differently. Tell
            us how many you need.
          </p>
          <Link className="btn" href="/custom-cakes?for=Custom%20candy%20arrangement#request">
            Ask about custom packaging
          </Link>
        </div>
      </section>
    </div>
  );
}
