'use client';
import { useSyncExternalStore } from 'react';
import type { CartLine, Choice } from '@/lib/types';

/** The basket lives in this browser. Only what was chosen is kept: names and prices always come from the server. */
const KEY = 'sweet-basket',
  none: CartLine[] = [];
let lines: CartLine[] = none,
  loaded = false;
const watchers = new Set<() => void>();
const valid = (l: unknown): l is CartLine => {
  const x = l as CartLine;
  return Boolean(
    x &&
    typeof x.slug === 'string' &&
    typeof x.variant === 'string' &&
    Number.isInteger(x.qty) &&
    x.qty > 0 &&
    typeof x.options === 'object',
  );
};
function read() {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    lines = Array.isArray(v) ? v.filter(valid) : none;
  } catch {
    lines = none;
  }
}
function write(next: CartLine[]) {
  lines = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private browsing: the basket lasts for this visit */
  }
  watchers.forEach((w) => w());
}
function watch(w: () => void) {
  if (!loaded) {
    loaded = true;
    read();
  }
  watchers.add(w);
  const other = (e: StorageEvent) => {
    if (e.key === KEY) {
      read();
      w();
    }
  };
  addEventListener('storage', other);
  return () => {
    watchers.delete(w);
    removeEventListener('storage', other);
  };
}
const same = (a: Record<string, Choice>, b: Record<string, Choice>) =>
  JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

export const useCart = () =>
  useSyncExternalStore(
    watch,
    () => {
      if (!loaded) {
        loaded = true;
        read();
      }
      return lines;
    },
    () => none,
  );
export const cart = {
  add(line: CartLine) {
    const i = lines.findIndex(
      (l) => l.slug === line.slug && l.variant === line.variant && same(l.options, line.options),
    );
    write(
      i < 0 ? [...lines, line] : lines.map((l, n) => (n === i ? { ...l, qty: Math.min(50, l.qty + line.qty) } : l)),
    );
    dispatchEvent(new CustomEvent('basket-added', { detail: line.slug }));
  },
  setQty(i: number, qty: number) {
    write(
      qty < 1 ? lines.filter((_, n) => n !== i) : lines.map((l, n) => (n === i ? { ...l, qty: Math.min(50, qty) } : l)),
    );
  },
  clear() {
    write(none);
  },
};
export const openBasket = () => dispatchEvent(new Event('basket-open'));
