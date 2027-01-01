'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { money } from '@/lib/shop';
import type { Quote } from '@/lib/types';
import { cart, useCart } from './cart';
import { Icon } from './icons';
import { Pic } from './pic';
import { Qty } from './qty';
import { Sheet } from './sheet';
import { useQuote } from './use-quote';

export function Lines({ quote, lines, fmt }: { quote: Quote; lines: number; fmt: (n: number) => string }) {
  return (
    <ul className="lines">
      {quote.lines.slice(0, lines).map((l, i) => (
        <li key={`${l.slug}-${l.variant}-${i}`}>
          <Pic photo={l.photo} sizes="88px" />
          <div>
            <Link href={`/products/${l.slug}`}>{l.name}</Link>
            <p className="small quiet">
              {[l.variantName, ...l.options.map((o) => `${o.label}: ${o.value}`)].filter(Boolean).join(' · ')}
            </p>
            {quote.problems
              .filter((p) => p.line === i)
              .map((p) => (
                <p className="err" key={p.message}>
                  {p.message}
                </p>
              ))}
            <div className="row">
              <Qty value={l.qty} set={(n) => cart.setQty(i, n)} name={l.name} />
              <button type="button" className="bin" onClick={() => cart.setQty(i, 0)} aria-label={`Remove ${l.name}`}>
                <Icon name="bin" size={20} />
              </button>
            </div>
          </div>
          <b className="num">{fmt(l.total)}</b>
        </li>
      ))}
    </ul>
  );
}
export const Empty = () => (
  <div className="empty-note">
    <p className="script">Nothing in here yet</p>
    <p>Start with something from the oven, the jars or the ice cream counter.</p>
    <div className="row">
      <Link className="btn" href="/menu">
        Explore the menu
      </Link>
    </div>
  </div>
);

export function Basket({ currency, locale }: { currency: string; locale: string }) {
  const lines = useCart(),
    [open, set] = useState(false),
    { quote, failed, retry, busy } = useQuote(lines, 'pickup', '', open && lines.length > 0),
    fmt = (n: number) => money(n, currency, locale),
    ready = quote && quote.lines.length === lines.length ? quote : null,
    n = lines.reduce((s, l) => s + l.qty, 0);
  useEffect(() => {
    const show = () => set(true);
    addEventListener('basket-open', show);
    return () => removeEventListener('basket-open', show);
  }, []);
  return (
    <>
      <button
        type="button"
        className="round bag"
        onClick={() => set(true)}
        aria-label={`Basket, ${n} ${n === 1 ? 'item' : 'items'}`}
      >
        <Icon name="bag" />
        {n > 0 && <span key={n}>{n}</span>}
      </button>
      <Sheet open={open} close={() => set(false)} title="Your basket" side="right">
        {!lines.length ? (
          <div
            onClick={(e) => {
              if ((e.target as Element).closest('a')) set(false);
            }}
          >
            <Empty />
          </div>
        ) : failed && !ready ? (
          <p className="notice bad">
            The basket could not be priced.{' '}
            <button type="button" className="link" onClick={retry}>
              Try again
            </button>
          </p>
        ) : !ready ? (
          <p role="status">{busy ? 'Checking prices…' : ''}</p>
        ) : (
          <>
            <div
              className="scroll"
              onClick={(e) => {
                if ((e.target as Element).closest('a')) set(false);
              }}
            >
              <Lines quote={ready} lines={lines.length} fmt={fmt} />
            </div>
            <div className="sheet-foot">
              <p className="sum">
                <span>Subtotal</span>
                <b>{fmt(ready.subtotal)}</b>
              </p>
              <p className="small quiet">Tax and any delivery are added at checkout.</p>
              <Link className="btn wide" href="/checkout" onClick={() => set(false)}>
                Go to checkout
              </Link>
              <Link className="link" href="/cart" onClick={() => set(false)}>
                View basket
              </Link>
            </div>
          </>
        )}
      </Sheet>
    </>
  );
}
