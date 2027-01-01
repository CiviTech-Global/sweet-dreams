'use client';
import Image from 'next/image';
import { useState } from 'react';
import { money } from '@/lib/shop';
import type { Product } from '@/lib/types';
import { Add } from './add';

const anyOf = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]!;
/** Fill a box piece by piece. Keyboard and screen reader users get the same plus and minus buttons as everyone else. */
export function BoxBuilder({ p, currency, locale }: { p: Product; currency: string; locale: string }) {
  const sweets = p.options.find((o) => o.kind === 'assortment')!,
    ribbon = p.options.find((o) => o.id === 'ribbon'),
    card = p.options.find((o) => o.kind === 'text');
  const [size, resize] = useState(p.variants[1]?.id ?? p.variants[0]!.id),
    [box, fill] = useState<string[]>([]),
    [tie, tieWith] = useState(ribbon?.kind === 'choice' ? ribbon.choices[0]!.id : ''),
    [message, write] = useState('');
  if (sweets.kind !== 'assortment') return null;
  const v = p.variants.find((x) => x.id === size)!,
    n = v.pieces ?? 9,
    left = n - box.length,
    counts = box.reduce<Record<string, number>>((m, id) => ({ ...m, [id]: (m[id] ?? 0) + 1 }), {}),
    colour = ribbon?.kind === 'choice' ? ribbon.choices.find((c) => c.id === tie)?.swatch : undefined,
    cols = Math.round(Math.sqrt(n));
  const allergens = [...new Set(sweets.pieces.filter((s) => counts[s.id]).flatMap((s) => s.allergens))];
  const change = (id: string) => {
      const m = p.variants.find((x) => x.id === id)!.pieces ?? 9;
      resize(id);
      fill(box.slice(0, m));
    },
    take = (i: number) => fill(box.filter((_, k) => k !== i));
  const surprise = () => {
    const next = [...box];
    while (next.length < n) next.push(anyOf(sweets.pieces).id);
    fill(next);
  };
  return (
    <div className="builder">
      <div className="tray-side">
        <div className="tray" style={{ '--cols': cols, '--tie': colour } as React.CSSProperties}>
          {Array.from({ length: n }, (_, i) => {
            const s = sweets.pieces.find((x) => x.id === box[i]);
            return s ? (
              <button type="button" key={i} onClick={() => take(i)} aria-label={`Take out ${s.label}`}>
                <Image src={s.image} alt="" width={180} height={180} sizes="130px" />
              </button>
            ) : (
              <span key={i} />
            );
          })}
        </div>
        <p className="row between">
          <b role="status">{left ? `${left} of ${n} places left` : 'The box is full'}</b>
          <span className="row">
            <button type="button" className="link" onClick={surprise} disabled={!left}>
              Surprise me
            </button>
            <button type="button" className="link" onClick={() => fill([])} disabled={!box.length}>
              Empty it
            </button>
          </span>
        </p>
      </div>
      <div className="form">
        <fieldset className="field">
          <legend>1. Choose a box</legend>
          <div className="picks">
            {p.variants.map((x) => (
              <label className="pick" key={x.id}>
                <input type="radio" name="box" checked={x.id === size} onChange={() => change(x.id)} />
                <span>
                  {x.name} <small>{money(x.price, currency, locale)}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <p className="label" id="fill">
            2. Fill it
          </p>
          <ul className="sweets" aria-labelledby="fill">
            {sweets.pieces.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => left && fill([...box, s.id])}
                  aria-disabled={!left}
                  aria-label={`Add ${s.label}${counts[s.id] ? `, ${counts[s.id]} in the box` : ''}`}
                >
                  <Image src={s.image} alt="" width={120} height={120} sizes="88px" />
                  <span>{s.label}</span>
                  {counts[s.id] ? <b key={counts[s.id]}>{counts[s.id]}</b> : null}
                </button>
              </li>
            ))}
          </ul>
        </div>
        {ribbon?.kind === 'choice' && (
          <fieldset className="field">
            <legend>3. Tie it</legend>
            <div className="picks">
              {ribbon.choices.map((c) => (
                <label className="pick" key={c.id}>
                  <input type="radio" name="ribbon" checked={c.id === tie} onChange={() => tieWith(c.id)} />
                  <span>
                    <i className="swatch" style={{ background: c.swatch }} />
                    {c.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {card?.kind === 'text' && (
          <div className="field">
            <label htmlFor="gift-card">
              4. Add a card <span className="quiet">optional</span>
            </label>
            <textarea
              id="gift-card"
              rows={2}
              maxLength={card.max}
              value={message}
              onChange={(e) => write(e.target.value)}
            />
            <span className="hint">{card.max - message.length} characters left.</span>
          </div>
        )}
        {allergens.length > 0 && (
          <p className="small quiet">
            <b>This box contains:</b> {allergens.join(', ')}. Everything is packed in one kitchen, so traces of the
            others are possible.
          </p>
        )}
        <Add
          wide
          disabled={left > 0}
          label={
            left
              ? `Add ${left} more ${left === 1 ? 'piece' : 'pieces'}`
              : `Add to basket, ${money(v.price, currency, locale)}`
          }
          name={p.name}
          line={{
            slug: p.slug,
            variant: size,
            qty: 1,
            options: {
              [sweets.id]: counts,
              ...(tie ? { ribbon: tie } : {}),
              ...(message.trim() && card ? { [card.id]: message.trim() } : {}),
            },
          }}
        />
      </div>
    </div>
  );
}
