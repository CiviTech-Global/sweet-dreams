'use client';
import { useEffect, useState } from 'react';
import type { CartLine, Method, Quote } from '@/lib/types';
import { askQuote } from './ask';
/** Keeps a server-calculated price for the basket. Older answers are dropped when the basket has changed since. */
export function useQuote(lines: CartLine[], method: Method = 'pickup', postcode = '', on = true) {
  const [state, set] = useState<{ quote: Quote | null; failed: boolean; busy: boolean }>({
      quote: null,
      failed: false,
      busy: true,
    }),
    [again, retry] = useState(0),
    body = JSON.stringify({ lines, method, postcode });
  useEffect(() => {
    if (!on) return;
    const stop = new AbortController();
    set((s) => ({ ...s, busy: true }));
    const t = setTimeout(async () => {
      try {
        const quote = await askQuote(JSON.parse(body), stop.signal);
        if (stop.signal.aborted) return;
        set({ quote, failed: false, busy: false });
      } catch {
        if (!stop.signal.aborted) set((s) => ({ ...s, failed: true, busy: false }));
      }
    }, 120);
    return () => {
      clearTimeout(t);
      stop.abort();
    };
  }, [body, on, again]);
  return {
    ...state,
    set: (quote: Quote) => set({ quote, failed: false, busy: false }),
    retry: () => retry((n) => n + 1),
  };
}
