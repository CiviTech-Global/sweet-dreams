import type { CartLine, Method, Product, Quote, Settings } from './types';
import { priceLine, stockProblems, totals, zoneFor } from './pricing';
import { openDays } from './schedule';
import { money } from './shop';

export interface QuoteInput {
  lines: CartLine[];
  method: Method;
  postcode: string;
}

/** Prices a basket and lists what can actually be booked. The checkout page and the order itself both use this one calculation. */
export function quoteFrom(
  { products: all, settings: s }: { products: Product[]; settings: Settings },
  input: QuoteInput,
  taken: Map<string, number>,
  cards: boolean,
): Quote {
  const find = (slug: string) => all.find((p) => p.slug === slug),
    o = s.ordering;
  const priced = input.lines.map((l) => priceLine(find(l.slug), l)),
    problems: Quote['problems'] = priced.flatMap((p, line) => p.problems.map((message) => ({ line, message }))),
    inBasket = input.lines.flatMap((l) => find(l.slug) ?? []);
  problems.push(...stockProblems(input.lines, find).map((message) => ({ message })));
  const subtotal = priced.reduce((n, p) => n + p.line.total, 0),
    methods = (
      [
        ['pickup', o.pickup],
        ['delivery', o.delivery && o.zones.length > 0 && cards],
      ] as const
    )
      .filter(([, on]) => on)
      .map(([m]) => m);
  let fee: number | null = input.method === 'pickup' ? 0 : null,
    zone: string | null = null;
  if (input.method === 'delivery') {
    const z = zoneFor(input.postcode, s),
      cold = inBasket.find((p) => p.pickupOnly);
    if (cold) problems.push({ message: `${cold.name} can only be collected from the shop.` });
    if (z) {
      zone = z.name;
      fee = z.fee;
      if (subtotal < z.minimum)
        problems.push({
          message: `Delivery to ${z.name.toLowerCase()} starts at ${money(z.minimum, s.currency, s.locale)}.`,
        });
    } else if (input.postcode)
      problems.push({ message: 'We do not deliver to that postcode yet. Collection is always possible.' });
  }
  const days = input.lines.length
    ? openDays(
        s,
        { leadDays: Math.max(0, ...inBasket.map((p) => p.leadDays)), bakeDays: inBasket.map((p) => p.bakeDays) },
        taken,
      )
    : [];
  if (input.lines.length && !days.length)
    problems.push({
      message:
        'No single day suits everything in this basket, because some items are only baked on certain days. Try splitting it into two orders.',
    });
  const t = totals(subtotal, fee ?? 0, s);
  return {
    lines: priced.map((p) => p.line),
    ...t,
    delivery: fee,
    taxLabel: s.tax.label,
    problems,
    days,
    methods,
    zone,
    payments: [
      ...(cards ? ['card' as const] : []),
      ...(o.payAtCounter && input.method === 'pickup' ? ['counter' as const] : []),
    ],
    open: o.open,
  };
}
