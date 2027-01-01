import { base, preview } from '@/lib/preview';
import type { QuoteInput } from '@/lib/quote';
import type { Dept, Photo, Product, Quote, Settings } from '@/lib/types';

export interface Hit {
  slug: string;
  name: string;
  short: string;
  dept: Dept;
  photo: Photo | null;
  from: number;
  words: string;
}
const read = async <T>(r: Response): Promise<T> => {
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
};
/** The static preview has no server to ask, so it reads one file with the menu and settings. */
let file: Promise<{ hits: Hit[]; products: Product[]; settings: Settings }> | undefined;
const shopFile = () =>
  (file ??= fetch(`${base}/shop.json`)
    .then((r) => read<Awaited<NonNullable<typeof file>>>(r))
    .catch((e) => {
      file = undefined;
      throw e;
    }));

export async function askQuote(input: QuoteInput, signal: AbortSignal): Promise<Quote> {
  if (preview) {
    const [{ quoteFrom }, s] = await Promise.all([import('@/lib/quote'), shopFile()]);
    return quoteFrom(s, input, new Map(), false);
  }
  return read(
    await fetch('/api/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal,
    }),
  );
}
export const askProducts = async (): Promise<Hit[]> =>
  preview ? (await shopFile()).hits : read(await fetch('/api/products'));
