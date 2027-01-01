'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { money } from '@/lib/shop';
import type { Product } from '@/lib/types';
import { Add } from './add';
import { gone } from './card';
import { Pic } from './pic';

const moods = [
  ['', 'Everything'],
  ['creamy', 'Creamy'],
  ['fruity', 'Fruity'],
  ['nutty', 'Nutty'],
  ['chocolatey', 'Chocolatey'],
  ['refreshing', 'Refreshing'],
] as const;
/** The ice cream counter: pick a pan to read about it. Arrow keys move along the case, as in any tab list. */
export function Counter({ flavours, currency, locale }: { flavours: Product[]; currency: string; locale: string }) {
  const [mood, feel] = useState(''),
    list = flavours.filter((f) => !mood || f.notes.includes(mood)),
    [slug, pick] = useState(flavours[0]?.slug),
    f = list.find((x) => x.slug === slug) ?? list[0],
    [size, resize] = useState(''),
    pans = useRef<HTMLDivElement>(null);
  if (!f) return null;
  const v = f.variants.find((x) => x.id === size) ?? f.variants[0]!,
    fmt = (n: number) => money(n, currency, locale);
  const move = (e: React.KeyboardEvent) => {
    const i = list.indexOf(f),
      n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[
        e.key
      ];
    if (n === undefined) return;
    e.preventDefault();
    const t = list[(n + list.length) % list.length]!;
    pick(t.slug);
    pans.current?.querySelector<HTMLButtonElement>(`#pan-${t.slug}`)?.focus();
  };
  return (
    <div className="counter">
      <div className="chips" role="group" aria-label="Filter flavours by mood">
        {moods.map(([m, l]) => (
          <button type="button" key={m} aria-pressed={mood === m} onClick={() => feel(m)}>
            {l}
          </button>
        ))}
      </div>
      <div className="case">
        <div className="pans" role="tablist" aria-label="Flavours" ref={pans} onKeyDown={move}>
          {list.map((x) => (
            <button
              type="button"
              role="tab"
              key={x.slug}
              id={`pan-${x.slug}`}
              aria-selected={x === f}
              aria-controls="flavour"
              tabIndex={x === f ? 0 : -1}
              onClick={() => pick(x.slug)}
            >
              <Pic photo={x.photos[0] ? { ...x.photos[0], alt: '' } : null} sizes="(max-width: 700px) 33vw, 200px" />
              <span>{x.name}</span>
            </button>
          ))}
        </div>
        <div
          className="flavour"
          role="tabpanel"
          id="flavour"
          aria-labelledby={`pan-${f.slug}`}
          style={{ '--tint': f.tint ?? 'var(--room-2)' } as React.CSSProperties}
          tabIndex={0}
        >
          <div key={f.slug} className="swap">
            <Pic photo={f.photos[0]} sizes="(max-width: 1000px) 90vw, 460px" />
            <div className="flavour-text">
              <p className="row">
                {f.signature && <span className="tag">Signature</span>}
                {f.bestseller && <span className="tag">Customer favourite</span>}
                {f.season && <span className="tag">{f.season}</span>}
                {gone(f) ? <span className="tag cocoa">Sold out</span> : <span className="tag">In the counter</span>}
              </p>
              <h3>{f.name}</h3>
              <p>{f.description}</p>
              <dl>
                <div>
                  <dt>Made with</dt>
                  <dd>{f.ingredients}</dd>
                </div>
                <div>
                  <dt>Contains</dt>
                  <dd>{f.allergens.join(', ') || 'Ask us about allergens'}</dd>
                </div>
              </dl>
            </div>
          </div>
          <fieldset className="field">
            <legend>Size</legend>
            <div className="picks">
              {f.variants.map((x) => (
                <label className="pick" key={x.id}>
                  <input type="radio" name="serving" checked={x === v} onChange={() => resize(x.id)} />
                  <span>
                    {x.name} <small>{fmt(x.price)}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="row">
            <Add
              line={{ slug: f.slug, variant: v.id, qty: 1, options: {} }}
              name={f.name}
              disabled={gone(f)}
              label={gone(f) ? 'Sold out' : `Add, ${fmt(v.price)}`}
              key={f.slug + v.id}
            />
            <Link className="link" href={`/products/${f.slug}`}>
              Full details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
