'use client';
import { useState } from 'react';
import { money } from '@/lib/shop';
import type { Choice, Product } from '@/lib/types';
import { Add } from './add';
import { Qty } from './qty';
import { gone } from './card';

/** Size, options and quantity for one product. The price shown here is a guide; the server sets the real one. */
export function Buy({ p, currency, locale }: { p: Product; currency: string; locale: string }) {
  const [variant, pick] = useState(p.variants[0]!.id),
    [qty, count] = useState(1),
    [options, choose] = useState<Record<string, Choice>>(() =>
      Object.fromEntries(p.options.flatMap((o) => (o.kind === 'choice' ? [[o.id, o.choices[0]!.id]] : []))),
    );
  const v = p.variants.find((x) => x.id === variant)!,
    out = gone(p),
    extra = p.options.reduce(
      (n, o) =>
        n +
        (o.kind === 'choice'
          ? (o.choices.find((c) => c.id === options[o.id])?.price ?? 0)
          : o.kind === 'text' && options[o.id]
            ? (o.price ?? 0)
            : 0),
      0,
    ),
    fmt = (n: number) => money(n, currency, locale);
  const clean = Object.fromEntries(
    Object.entries(options)
      .filter(([, x]) => (typeof x === 'string' ? x.trim() : true))
      .map(([k, x]) => [k, typeof x === 'string' ? x.trim() : x]),
  );
  return (
    <div className="buy form">
      <p className="price num" aria-live="polite">
        {fmt((v.price + extra) * qty)}
      </p>
      <fieldset className="field">
        <legend>Size</legend>
        <div className="picks">
          {p.variants.map((x) => (
            <label className="pick" key={x.id}>
              <input type="radio" name="size" checked={x.id === variant} onChange={() => pick(x.id)} />
              <span>
                {x.name} <small>{fmt(x.price)}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {p.options.map((o) =>
        o.kind === 'choice' ? (
          <fieldset className="field" key={o.id}>
            <legend>{o.label}</legend>
            <div className="picks">
              {o.choices.map((c) => (
                <label className="pick" key={c.id}>
                  <input
                    type="radio"
                    name={o.id}
                    checked={options[o.id] === c.id}
                    onChange={() => choose({ ...options, [o.id]: c.id })}
                  />
                  <span>
                    {c.swatch && <i className="swatch" style={{ background: c.swatch }} />}
                    {c.label}
                    {c.price ? <small> +{fmt(c.price)}</small> : null}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : o.kind === 'text' ? (
          <div className="field" key={o.id}>
            <label htmlFor={`o-${o.id}`}>
              {o.label}
              {o.price ? ` (+${fmt(o.price)})` : ''} <span className="quiet">optional</span>
            </label>
            <input
              id={`o-${o.id}`}
              maxLength={o.max}
              value={(options[o.id] as string) ?? ''}
              onChange={(e) => choose({ ...options, [o.id]: e.target.value })}
              aria-describedby={`h-${o.id}`}
            />
            <span className="hint" id={`h-${o.id}`}>
              {o.hint ? `${o.hint} ` : ''}Up to {o.max} characters.
            </span>
          </div>
        ) : null,
      )}
      <div className="row buyrow">
        <Qty value={qty} set={count} name={p.name} max={Math.min(50, p.stock ?? 50) || 1} />
        <Add
          line={{ slug: p.slug, variant, qty, options: clean }}
          name={p.name}
          disabled={out}
          label={out ? 'Sold out' : p.availability === 'preorder' ? 'Add pre-order' : 'Add to basket'}
        />
      </div>
    </div>
  );
}
