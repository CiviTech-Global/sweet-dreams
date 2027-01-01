'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { preview } from '@/lib/preview';
import { nav } from './header-nav';
import { Basket } from './basket';
import { Icon } from './icons';
import { Logo } from './logo';
import { Search } from './search';
import { Sheet } from './sheet';

export function Header({ currency, locale, sample }: { currency: string; locale: string; sample: boolean }) {
  const path = usePathname().replace(/(.)\/$/, '$1'),
    [open, set] = useState(false),
    here = (h: string) => (path === h ? ('page' as const) : undefined);
  return (
    <>
      {sample && (
        <aside aria-label="Notice">
          <p className="preview">
            Preview. Products, prices and shop details are samples until the shop confirms them.
            {preview && ' Ordering and forms are switched off.'}
          </p>
        </aside>
      )}
      <header className="top">
        <div className="wrap">
          <button type="button" className="round burger" onClick={() => set(true)} aria-label="Menu">
            <Icon name="menu" />
          </button>
          <Link href="/" className="home" aria-current={here('/')}>
            <Logo id="logo-top" />
          </Link>
          <nav aria-label="Main">
            {nav.map(([h, l]) => (
              <Link key={h} href={h} aria-current={here(h)}>
                {l}
              </Link>
            ))}
          </nav>
          <div className="tools">
            <Search currency={currency} locale={locale} />
            <Basket currency={currency} locale={locale} />
          </div>
        </div>
      </header>
      <Sheet open={open} close={() => set(false)} title="Menu" side="left">
        <nav
          className="bignav"
          aria-label="Menu"
          onClick={(e) => {
            if ((e.target as Element).closest('a')) set(false);
          }}
        >
          {[['/', 'Home'] as const, ...nav].map(([h, l]) => (
            <Link key={h} href={h} aria-current={here(h)}>
              {l}
            </Link>
          ))}
          <Link className="btn" href="/menu">
            See the whole menu
          </Link>
        </nav>
      </Sheet>
    </>
  );
}
