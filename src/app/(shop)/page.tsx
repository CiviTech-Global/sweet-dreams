import Image from 'next/image';
import Link from 'next/link';
import { Card, toCard } from '@/components/card';
import { Ph } from '@/components/bits';
import { Icon } from '@/components/icons';
import { Pic } from '@/components/pic';
import { brand } from '@/content/brand';
import { shots } from '@/content/shots';
import { rooms } from '@/lib/shop';
import { onMenu, shop } from '@/server/catalog';

export const metadata = { alternates: { canonical: '/' } };
const craft = [
  ['Time', 'Dough rests overnight. Caramel cooks until it is ready, not until the clock says so.'],
  ['Hands', 'Loaves are shaped, chocolates are dipped and cakes are finished one at a time.'],
  ['Ingredients', 'Butter, cream, fruit, nuts and real vanilla come first. The ingredient list is on every product.'],
  ['Curiosity', 'Something new is always being tried in the back. The good ones reach the counter.'],
] as const;
const occasions = [
  'Birthday cake',
  'Wedding cake',
  'Anniversary cake',
  'Corporate cake',
  'Themed cake',
  'Cupcake collection',
  'Dessert table',
  'Custom candy arrangement',
];
export default async function Home() {
  const { products, collections, categories, settings: s } = await shop(),
    on = products.filter(onMenu),
    best = on.filter((p) => p.bestseller).slice(0, 8),
    seasonal = collections.filter((c) => c.active && c.kind === 'seasonal').slice(0, 3);
  return (
    <>
      <section className="hero">
        <div className="lamps" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <Image
              key={n}
              src="/renders/globe.webp"
              alt=""
              width={420}
              height={1426}
              className={`lamp l${n}`}
              sizes="150px"
              loading="eager"
            />
          ))}
        </div>
        <div className="arcade">
          <div className="arch side a1">
            <Pic photo={shots.heroLeft} sizes="(max-width: 900px) 46vw, 30vw" first quality={85} />
          </div>
          <div className="arch door">
            <p className="script">{brand.line}</p>
            <h1>
              A Little Sweetness. <b>A Lot of Happiness.</b>
            </h1>
            <p className="lead">
              Warm croissants in the morning, a box of chocolates for someone you love, and two scoops on the walk home.
            </p>
            <div className="row">
              <Link className="btn" href="/menu">
                Explore our menu
              </Link>
              <Link className="btn line" href="/menu?show=now">
                Order something sweet
              </Link>
            </div>
          </div>
          <div className="arch side a2">
            <Pic photo={shots.heroRight} sizes="(max-width: 900px) 46vw, 30vw" first quality={85} />
          </div>
        </div>
        <div className="sill" aria-hidden="true">
          {['salted', 'raspberry', 'pistachio', 'strawberry', 'lavender', 'hazelnut', 'passion'].map((b) => (
            <Image key={b} src={`/bonbons/${b}.webp`} alt="" width={360} height={360} sizes="110px" loading="eager" />
          ))}
        </div>
        <div className="tiles" aria-hidden="true" />
      </section>

      <section className="section wrap">
        <div className="head" data-rise>
          <h2>
            Three rooms, <b>one sweet tooth</b>
          </h2>
          <p>Each room has its own oven, kettle or churn. You can wander through all of them with one basket.</p>
        </div>
        <div className="rooms">
          <Link href="/bakery" className="room-card r-bakery" data-room="bakery" data-rise>
            <Pic photo={shots.roomBakery} sizes="(max-width: 900px) 92vw, 420px" />
            <div>
              <p className="script">{rooms.bakery.line}</p>
              <h3>{rooms.bakery.name}</h3>
              <p>{rooms.bakery.blurb}</p>
              <span className="go">
                Step into the bakery <Icon name="arrow" />
              </span>
            </div>
          </Link>
          <Link
            href="/candy"
            className="room-card r-candy"
            data-room="candy"
            data-rise
            style={{ '--d': '.1s' } as React.CSSProperties}
          >
            <div>
              <p className="script">{rooms.candy.line}</p>
              <h3>{rooms.candy.name}</h3>
              <p>{rooms.candy.blurb}</p>
              <span className="go">
                Open the cabinet <Icon name="arrow" />
              </span>
            </div>
            <div className="cabinet">
              {shots.cabinet.map((c) => (
                <Pic key={c.src} photo={c} sizes="(max-width: 900px) 46vw, 210px" />
              ))}
            </div>
          </Link>
          <Link
            href="/ice-cream"
            className="room-card r-ice"
            data-room="ice-cream"
            data-rise
            style={{ '--d': '.2s' } as React.CSSProperties}
          >
            <div>
              <p className="script">{rooms['ice-cream'].line}</p>
              <h3>{rooms['ice-cream'].name}</h3>
              <p>{rooms['ice-cream'].blurb}</p>
              <span className="go">
                See the counter <Icon name="arrow" />
              </span>
            </div>
            <Pic photo={shots.roomIce} sizes="(max-width: 900px) 92vw, 420px" />
          </Link>
        </div>
      </section>

      <section className="section shelf-section">
        <div className="wrap">
          <div className="head" data-rise>
            <h2>
              What people <b>come back for</b>
            </h2>
            <Link className="link" href="/menu?show=bestseller">
              All bestsellers
            </Link>
          </div>
          <div className="grid scroller">
            {best.map((p) => (
              <Card
                key={p.slug}
                p={toCard(p)}
                categoryName={categories.find((c) => c.slug === p.category)?.name}
                currency={s.currency}
                locale={s.locale}
                sizes="(max-width: 700px) 70vw, 320px"
              />
            ))}
          </div>
        </div>
      </section>

      <section className="craft dark">
        <div className="craft-pic">
          <Pic photo={shots.craft} sizes="(max-width: 900px) 100vw, 52vw" />
        </div>
        <div className="craft-text">
          <h2 data-rise>
            Made by people, <b>not by lines</b>
          </h2>
          <dl>
            {craft.map(([t, d]) => (
              <div key={t} data-rise>
                <dt>{t}</dt>
                <dd>{d}</dd>
              </div>
            ))}
          </dl>
          <Link className="btn line" href="/about">
            How we work
          </Link>
        </div>
      </section>

      {seasonal.length > 0 && (
        <section className="section wrap">
          <div className="head" data-rise>
            <h2>
              Here for <b>a little while</b>
            </h2>
            <p>Small collections that follow the season. When they are gone, they are gone until next year.</p>
          </div>
          <div className="seasons">
            {seasonal.map((c, i) => (
              <Link key={c.slug} href={`/collections/${c.slug}`} className={`season s${i}`} data-rise>
                <Pic photo={c.photo} sizes={i ? '(max-width: 900px) 92vw, 40vw' : '(max-width: 900px) 92vw, 56vw'} />
                <div>
                  <h3>{c.name}</h3>
                  <p>{c.blurb}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section party">
        <div className="wrap party-in">
          <div data-rise>
            <p className="script">For the big days</p>
            <h2>
              Tell us the occasion. <b>We will bring the cake.</b>
            </h2>
            <p className="lead">
              Every celebration order starts with a conversation. We send a quotation first, and you pay only once you
              are happy with it.
            </p>
            <Link className="btn" href="/custom-cakes">
              Start a custom order
            </Link>
          </div>
          <div className="party-pic" data-rise>
            <Pic photo={shots.party} sizes="(max-width: 900px) 80vw, 480px" />
          </div>
          <ul className="occasions" data-rise>
            {occasions.map((o) => (
              <li key={o}>
                <Link href={`/custom-cakes?for=${encodeURIComponent(o)}#request`}>
                  {o}
                  <Icon name="arrow" size={20} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section wrap">
        <div className="head" data-rise>
          <h2>Kind words</h2>
          <p>
            <Ph>Placeholder reviews</Ph> These show the layout only. Replace them with genuine, permitted reviews before
            launch.
          </p>
        </div>
        <div className="words">
          {[
            [
              'Placeholder review about a birthday cake: how it looked, how it tasted, and whether there was any left.',
              'bakery',
            ],
            ['Placeholder review about a gift box, from someone who was given one.', 'candy'],
            ['Placeholder review about a family visit to the ice cream counter on a warm evening.', 'ice-cream'],
          ].map(([t, r], i) => (
            <figure key={r} data-room={r} data-rise style={{ '--d': `${i / 10}s` } as React.CSSProperties}>
              <Icon name={r as 'bakery'} size={30} />
              <blockquote>{t}</blockquote>
              <figcaption>
                <Ph>customer name</Ph>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="section tight">
        <div className="wrap">
          <div className="head" data-rise>
            <h2>
              From <b>the counter</b>
            </h2>
            <p>
              {s.store.social[0] ? (
                <a className="link" href={s.store.social[0].url} rel="noopener">
                  Follow us on {s.store.social[0].label}
                </a>
              ) : (
                <Ph>link to the shop's social account</Ph>
              )}
            </p>
          </div>
        </div>
        <ul className="gallery">
          {shots.gallery.map((g, i) => (
            <li key={g.src} className={`g${i}`}>
              <Pic photo={g} sizes="(max-width: 700px) 50vw, 33vw" />
            </li>
          ))}
        </ul>
      </section>

      <section className="packed">
        <Pic photo={shots.family} sizes="100vw" quality={85} />
        <div className="wrap">
          <div className="card-note" data-rise>
            <h2>
              Wrapped like <b>a present</b>, because it usually is
            </h2>
            <p>Choose the box, fill it yourself and add a card.</p>
            <Link className="btn" href="/gifts">
              Find a gift
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
