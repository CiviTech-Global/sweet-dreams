'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { fromPrice, money, rooms } from '@/lib/shop';
import type { Category, Dept } from '@/lib/types';
import { Card, gone, type CardProduct } from './card';
import { Icon } from './icons';
import { matches } from './search';

const STEP = 24;
const sorts = { featured: 'Our order', low: 'Price, low to high', high: 'Price, high to low', name: 'Name' } as const;
const shows = { bestseller: 'Bestsellers', new: 'New', seasonal: 'Seasonal', now: 'Available now' } as const;
const passes: Record<keyof typeof shows, (p: CardProduct) => boolean> = {
  bestseller: (p) => p.bestseller,
  new: (p) => p.isNew,
  seasonal: (p) => Boolean(p.season),
  now: (p) => !gone(p) && !p.leadDays,
};

/** The product grid with its filters. Every choice is kept in the address, so a filtered view can be shared or reloaded. */
export function Catalogue({
  products,
  categories,
  currency,
  locale,
  all = false,
  heading,
}: {
  products: CardProduct[];
  categories: Category[];
  currency: string;
  locale: string;
  all?: boolean;
  heading: string;
}) {
  const params = useSearchParams(),
    router = useRouter(),
    path = usePathname(),
    get = (k: string) => params.get(k) ?? '';
  const room = get('room') as Dept | '',
    cat = get('type'),
    show = get('show') as keyof typeof shows | '',
    max = Number(get('max')) || 0,
    sort = (get('sort') || 'featured') as keyof typeof sorts,
    q = get('q'),
    [typed, type] = useState(q),
    view = params.toString(),
    [more, extend] = useState({ view, n: STEP }),
    limit = all ? (more.view === view ? more.n : STEP) : Infinity;
  const put = (changes: Record<string, string>) => {
    const n = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes))
      if (v) n.set(k, v);
      else n.delete(k);
    router.replace(`${path}${n.size ? `?${n}` : ''}`, { scroll: false });
  };
  useEffect(() => {
    type(q);
  }, [q]);
  useEffect(() => {
    if (typed === q) return;
    const t = setTimeout(() => put({ q: typed.trim() }), 250);
    return () => clearTimeout(t);
  });
  const top = Math.ceil(Math.max(...products.map((p) => fromPrice(p.variants)), 100) / 500) * 5,
    steps = [5, 10, 20, 40].filter((n) => n < top);
  const shown = useMemo(() => {
    const l = products.filter(
      (p) =>
        (!room || p.dept === room) &&
        (!cat || p.category === cat) &&
        (!show || passes[show]?.(p)) &&
        (!max || fromPrice(p.variants) <= max * 100) &&
        (!q ||
          matches(
            q,
            p.name,
            p.short,
            p.ingredients,
            p.notes.join(' '),
            categories.find((c) => c.slug === p.category)?.name ?? '',
          )),
    );
    return sort === 'low'
      ? l.toSorted((a, b) => fromPrice(a.variants) - fromPrice(b.variants))
      : sort === 'high'
        ? l.toSorted((a, b) => fromPrice(b.variants) - fromPrice(a.variants))
        : sort === 'name'
          ? l.toSorted((a, b) => a.name.localeCompare(b.name))
          : l;
  }, [products, categories, room, cat, show, max, sort, q]);
  const cats = categories.filter((c) => (!room || c.dept === room) && products.some((p) => p.category === c.slug)),
    active = Boolean(room || cat || show || max || q);
  return (
    <section className="wrap catalogue" aria-label={heading} id="menu">
      {all && <h2 className="sr">{heading}</h2>}
      <div className="filters">
        <div className="find">
          <label className="sr" htmlFor="find">
            Search these products
          </label>
          <Icon name="search" />
          <input id="find" type="search" placeholder="Search" value={typed} onChange={(e) => type(e.target.value)} />
        </div>
        {all && (
          <div className="chips" role="group" aria-label="Room">
            {(Object.keys(rooms) as Dept[]).map((d) => (
              <button
                type="button"
                key={d}
                data-room={d}
                aria-pressed={room === d}
                onClick={() => put({ room: room === d ? '' : d, type: '' })}
              >
                <Icon name={d} size={20} />
                {rooms[d].nav}
              </button>
            ))}
          </div>
        )}
        <details className="more">
          <summary className="btn soft sm">
            <Icon name="filter" size={20} /> Filter and sort
          </summary>
        </details>
        <div className="selects">
          <label>
            <span>Show</span>
            <select value={show} onChange={(e) => put({ show: e.target.value })}>
              <option value="">Everything</option>
              {Object.entries(shows).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Price</span>
            <select value={max || ''} onChange={(e) => put({ max: e.target.value })}>
              <option value="">Any price</option>
              {steps.map((n) => (
                <option key={n} value={n}>
                  Up to {money(n * 100, currency, locale).replace(/\.00$/, '')}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Sort</span>
            <select value={sort} onChange={(e) => put({ sort: e.target.value === 'featured' ? '' : e.target.value })}>
              {Object.entries(sorts).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      {(!all || room) && (
        <div className="chips types" role="group" aria-label="Type">
          <button type="button" aria-pressed={!cat} onClick={() => put({ type: '' })}>
            All
          </button>
          {cats.map((c) => (
            <button
              type="button"
              key={c.slug}
              aria-pressed={cat === c.slug}
              onClick={() => put({ type: cat === c.slug ? '' : c.slug })}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}
      <p className="count small quiet" role="status">
        {shown.length} {shown.length === 1 ? 'treat' : 'treats'}
        {active && (
          <>
            {' '}
            <button
              type="button"
              className="link"
              onClick={() => {
                type('');
                router.replace(path, { scroll: false });
              }}
            >
              Clear filters
            </button>
          </>
        )}
      </p>
      {shown.length ? (
        <div className="grid">
          {shown.slice(0, limit).map((p) => (
            <Card
              key={p.slug}
              p={p}
              categoryName={categories.find((c) => c.slug === p.category)?.name}
              currency={currency}
              locale={locale}
            />
          ))}
        </div>
      ) : (
        <div className="empty-note">
          <p className="script">Nothing fits all of that</p>
          <p>Try fewer filters, or search for an ingredient.</p>
        </div>
      )}
      {shown.length > limit && (
        <p className="row center">
          <button type="button" className="btn line" onClick={() => extend({ view, n: limit + STEP })}>
            Show more, {shown.length - limit} left
          </button>
        </p>
      )}
    </section>
  );
}
