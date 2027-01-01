import Link from 'next/link';
import { brand } from '@/content/brand';
import type { Settings } from '@/lib/types';
import { Or, Ph } from './bits';
import { nav } from './header-nav';
import { Logo } from './logo';
import { Newsletter } from './newsletter';
import { Opening } from './opening';
export function Footer({ s, today }: { s: Settings; today: number }) {
  return (
    <footer className="foot dark">
      <div className="tiles" aria-hidden="true" />
      <div className="wrap foot-top">
        <div>
          <Logo light id="logo-foot" />
          <p className="script">{brand.promise}</p>
          <h2 className="h-small">A letter when something new is ready</h2>
          <Newsletter />
        </div>
        <div className="foot-cols">
          <nav aria-label="Footer">
            <h2 className="h-small">The shop</h2>
            <ul className="plain">
              <li>
                <Link href="/">Home</Link>
              </li>
              <li>
                <Link href="/menu">Whole menu</Link>
              </li>
              {nav.map(([h, l]) => (
                <li key={h}>
                  <Link href={h}>{l}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="h-small">Visit</h2>
            <address>
              <Or value={s.store.address} ask="street address" />
              <br />
              <Or value={[s.store.city, s.store.postcode].filter(Boolean).join(' ')} ask="city and postcode" />
              <br />
              {s.store.phone ? (
                <a href={`tel:${s.store.phone.replace(/[^+\d]/g, '')}`}>{s.store.phone}</a>
              ) : (
                <Ph>phone number</Ph>
              )}
              <br />
              {s.store.email ? <a href={`mailto:${s.store.email}`}>{s.store.email}</a> : <Ph>email address</Ph>}
            </address>
            <p className="social">
              {s.store.social.length ? (
                s.store.social.map((x) => (
                  <a key={x.url} href={x.url} rel="noopener">
                    {x.label}
                  </a>
                ))
              ) : (
                <Ph>social media links</Ph>
              )}
            </p>
          </div>
          <div>
            <h2 className="h-small">Open{s.sample && <small> (sample hours)</small>}</h2>
            <Opening s={s} today={today} />
          </div>
        </div>
      </div>
      <div className="wrap foot-end">
        <p>
          © {new Date().getFullYear()} {brand.name}
        </p>
        <ul className="plain">
          <li>
            <Link href="/legal/privacy">Privacy</Link>
          </li>
          <li>
            <Link href="/legal/terms">Terms</Link>
          </li>
          <li>
            <Link href="/legal/delivery">Delivery and returns</Link>
          </li>
          <li>
            <Link href="/legal/allergens">Allergens</Link>
          </li>
          <li>
            <Link href="/credits">Photo credits</Link>
          </li>
          <li>
            <Link href="/brand">Brand</Link>
          </li>
        </ul>
        <p>Photographs are illustrative and may differ from what we serve.</p>
      </div>
    </footer>
  );
}
