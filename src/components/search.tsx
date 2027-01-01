'use client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { money, rooms } from '@/lib/shop';
import { askProducts, type Hit } from './ask';
import { Icon } from './icons';
import { Pic } from './pic';
import { Sheet } from './sheet';

export const matches = (q: string, ...fields: string[]) => {
  const t = fields.join(' ').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  return q
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => t.includes(w));
};
export function Search({ currency, locale }: { currency: string; locale: string }) {
  const [open, set] = useState(false),
    [q, type] = useState(''),
    [all, load] = useState<Hit[] | null>(null),
    [failed, fail] = useState(false),
    router = useRouter();
  useEffect(() => {
    if (!open || all) return;
    askProducts()
      .then(load)
      .catch(() => fail(true));
  }, [open, all]);
  const found = useMemo(
    () => (q.trim() && all ? all.filter((p) => matches(q, p.name, p.short, p.words, rooms[p.dept].name)) : []),
    [q, all],
  );
  const close = () => set(false);
  return (
    <>
      <button type="button" className="round" onClick={() => set(true)} aria-label="Search">
        <Icon name="search" />
      </button>
      <Sheet open={open} close={close} title="Search the shop" side="top">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            close();
            router.push(`/menu?q=${encodeURIComponent(q.trim())}`);
          }}
          className="searchbox"
        >
          <Icon name="search" />
          <label className="sr" htmlFor="q">
            Search for a treat
          </label>
          <input
            id="q"
            type="search"
            autoFocus
            autoComplete="off"
            placeholder="Pistachio, birthday, caramel…"
            value={q}
            onChange={(e) => type(e.target.value)}
          />
        </form>
        <p className="sr" role="status">
          {q.trim() && all ? `${found.length} found` : ''}
        </p>
        {failed ? (
          <p className="notice bad">
            Search is not available right now. You can still browse{' '}
            <Link href="/menu" onClick={close}>
              the whole menu
            </Link>
            .
          </p>
        ) : q.trim() ? (
          found.length ? (
            <ul className="hits">
              {found.slice(0, 8).map((p) => (
                <li key={p.slug}>
                  <Link href={`/products/${p.slug}`} onClick={close}>
                    <Pic photo={p.photo} sizes="72px" />
                    <span>
                      <b>{p.name}</b>
                      <small>{rooms[p.dept].name}</small>
                    </span>
                    <span className="num">from {money(p.from, currency, locale)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            all && <p>Nothing matches “{q.trim()}”. Try an ingredient, such as raspberry or hazelnut.</p>
          )
        ) : (
          <p className="row">
            {['Chocolate', 'Strawberry', 'Pistachio', 'Gift', 'Lemon'].map((t) => (
              <button type="button" className="tag room" key={t} onClick={() => type(t)}>
                {t}
              </button>
            ))}
          </p>
        )}
      </Sheet>
    </>
  );
}
