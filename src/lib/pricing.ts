import type { CartLine, Product, QuoteLine, Settings } from '@/lib/types';

/** Prices one basket line from the catalogue. The browser's own idea of a price is never used. */
export function priceLine(product: Product | undefined, line: CartLine): { line: QuoteLine; problems: string[] } {
  const problems: string[] = [],
    blank: QuoteLine = {
      slug: line.slug,
      name: product?.name ?? 'Unavailable item',
      photo: product?.photos[0] ?? null,
      variant: line.variant,
      variantName: '',
      options: [],
      raw: line,
      qty: line.qty,
      unit: 0,
      total: 0,
    };
  if (!product || product.availability === 'hidden')
    return { line: blank, problems: ['This item is no longer on the menu.'] };
  const variant = product.variants.find((v) => v.id === line.variant);
  if (!variant) return { line: blank, problems: [`${product.name}: that size is no longer available.`] };
  if (product.availability === 'soldout') problems.push(`${product.name} is sold out.`);
  if (product.stock !== null && product.stock < line.qty)
    problems.push(
      product.stock > 0 ? `Only ${product.stock} of ${product.name} left.` : `${product.name} is sold out.`,
    );
  let unit = variant.price;
  const options: QuoteLine['options'] = [];
  for (const o of product.options) {
    const given = line.options[o.id];
    if (o.kind === 'choice') {
      const c = o.choices.find((x) => x.id === given) ?? (given === undefined ? o.choices[0] : undefined);
      if (!c) problems.push(`${product.name}: choose ${o.label.toLowerCase()} again.`);
      else {
        unit += c.price ?? 0;
        options.push({ label: o.label, value: c.label });
      }
    } else if (o.kind === 'text') {
      const t = typeof given === 'string' ? given.trim() : '';
      if (t.length > o.max)
        problems.push(`${product.name}: ${o.label.toLowerCase()} can be up to ${o.max} characters.`);
      else if (t) {
        unit += o.price ?? 0;
        options.push({ label: o.label, value: t });
      }
    } else {
      const counts = typeof given === 'object' && given ? Object.entries(given).filter(([, n]) => n > 0) : [],
        picked = counts.map(([id, n]) => ({ piece: o.pieces.find((p) => p.id === id), n }));
      const sum = counts.reduce((s, [, n]) => s + n, 0);
      if (picked.some((p) => !p.piece || !Number.isInteger(p.n)) || sum !== variant.pieces)
        problems.push(`${product.name}: fill all ${variant.pieces} places in the box.`);
      else options.push({ label: o.label, value: picked.map((p) => `${p.n} × ${p.piece!.label}`).join(', ') });
    }
  }
  return { line: { ...blank, variantName: variant.name, options, unit, total: unit * line.qty }, problems };
}

/** The same product in several lines still draws on one stock. */
export function stockProblems(lines: CartLine[], find: (slug: string) => Product | undefined) {
  const need = new Map<string, number>();
  for (const l of lines) need.set(l.slug, (need.get(l.slug) ?? 0) + l.qty);
  return [...need].flatMap(([slug, n]) => {
    const p = find(slug);
    return p && p.stock !== null && p.stock < n && lines.filter((l) => l.slug === slug).length > 1
      ? [`Only ${p.stock} of ${p.name} left in total.`]
      : [];
  });
}

export const zoneFor = (postcode: string, s: Settings) => {
  const p = postcode.replace(/\s/g, '').toUpperCase();
  return p
    ? (s.ordering.zones
        .flatMap((z) => z.prefixes.map((x) => ({ z, x: x.replace(/\s/g, '').toUpperCase() })))
        .filter(({ x }) => p.startsWith(x))
        .sort((a, b) => b.x.length - a.x.length)[0]?.z ?? null)
    : null;
};

export function totals(subtotal: number, delivery: number, s: Settings) {
  const packaging = subtotal ? s.ordering.packagingFee : 0,
    tax = Math.round(((subtotal + packaging + delivery) * s.tax.bps) / 10_000);
  return { subtotal, packaging, delivery, tax, total: subtotal + packaging + delivery + tax };
}
