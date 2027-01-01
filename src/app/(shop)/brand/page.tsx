import type { Metadata } from 'next';
import { Icon } from '@/components/icons';
import { Mark } from '@/components/logo';
import { Pic } from '@/components/pic';
import { brand } from '@/content/brand';
import { base as root } from '@/lib/preview';
import { shots } from '@/content/shots';
export const metadata: Metadata = {
  title: 'Brand',
  description: `The ${brand.name} logo, colours, type and packaging.`,
  robots: { index: false },
};
const base = [
    ['Vanilla', '#fbf3e6'],
    ['Ivory', '#fffbf4'],
    ['Blush', '#f0c7bd'],
    ['Cocoa', '#3b1a17'],
    ['Strawberry', '#b81f35'],
    ['Brass', '#b58545'],
  ] as const,
  roomsC = [
    ['Butter and caramel', 'bakery', '#f7dfa0', '#96511c'],
    ['Lavender and violet', 'candy', '#dccdea', '#64438a'],
    ['Pistachio and moss', 'ice-cream', '#cbdbb0', '#3f5c2c'],
  ] as const;
export default function Brand() {
  return (
    <>
      <section className="wrap section tight">
        <h1>
          The <b>brand</b>
        </h1>
        <p className="lead">
          A crescent moon that is also a croissant, holding one round sweet. Everything else follows from the shop:
          arches, brass, marble and a little mosaic.
        </p>
        <div className="brand-logos">
          {[
            ['logo', ''],
            ['logo-stacked-light', 'dark'],
            ['mark', ''],
            ['logo-light', 'dark'],
          ].map(([f, d]) => (
            <a key={f} className={d} href={`${root}/brand/${f}.svg`} download>
              <img src={`${root}/brand/${f}.svg`} alt={`${brand.name} logo, ${f!.replaceAll('-', ' ')}`} />
            </a>
          ))}
        </div>
      </section>
      <section className="wrap section tight">
        <h2 className="solo">Colour</h2>
        <p className="lead">
          Six colours run through the whole site. Each room adds one pair of its own, and only inside that room.
        </p>
        <ul className="colours">
          {base.map(([n, h]) => (
            <li key={n}>
              <span style={{ background: h }} />
              <b>{n}</b>
              <small>{h}</small>
            </li>
          ))}
        </ul>
        <ul className="colours rooms-c">
          {roomsC.map(([n, r, a, b]) => (
            <li key={n}>
              <span style={{ background: `linear-gradient(90deg, ${a} 50%, ${b} 50%)` }} />
              <b>{n}</b>
              <small>
                <Icon name={r} size={18} /> {a} {b}
              </small>
            </li>
          ))}
        </ul>
      </section>
      <section className="wrap section tight">
        <h2 className="solo">Type</h2>
        <div className="type">
          <div>
            <p className="display" style={{ fontSize: '4.5rem' }}>
              Elsie <b>Black</b>
            </p>
            <p>Headings and prices on packaging. One thought in regular, the point of it in black.</p>
          </div>
          <div>
            <p className="script" style={{ fontSize: '3.6rem' }}>
              Molle
            </p>
            <p>Painted-sign lettering. One short line at a time, never for anything you have to read twice.</p>
          </div>
          <div>
            <p style={{ fontSize: '3.2rem', fontWeight: 650, lineHeight: 1.1 }}>Figtree</p>
            <p>Everything else: text, buttons, forms and labels.</p>
          </div>
        </div>
      </section>
      <section className="wrap section tight">
        <h2 className="solo">Shapes</h2>
        <ul className="shapes">
          <li data-room="bakery">
            <i className="shape-arch" />
            The bakery is an arch, like the oven door.
          </li>
          <li data-room="candy">
            <i className="shape-cabinet" />
            The candy shop is a cabinet window.
          </li>
          <li data-room="ice-cream">
            <i className="shape-scoop" />
            The ice cream parlour is a scoop.
          </li>
        </ul>
      </section>
      <section className="wrap section tight">
        <h2 className="solo">Packaging</h2>
        <div className="packs">
          {[shots.cake, shots.moonbox, shots.jars, shots.tubs, shots.plumbox, shots.bags].map((p) => (
            <Pic key={p.src} photo={p} sizes="(max-width: 700px) 46vw, 30vw" />
          ))}
        </div>
        <p className="row" aria-hidden="true" style={{ marginTop: 40 }}>
          <Mark id="m1" size={120} />
          <Mark id="m2" size={64} />
          <Mark id="m3" size={32} />
        </p>
      </section>
    </>
  );
}
