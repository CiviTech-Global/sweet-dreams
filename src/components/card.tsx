import Link from 'next/link';
import { fromPrice, money } from '@/lib/shop';
import type { Product } from '@/lib/types';
import { Add } from './add';
import { Pic } from './pic';

export type CardProduct = Pick<
  Product,
  | 'slug'
  | 'name'
  | 'short'
  | 'dept'
  | 'category'
  | 'photos'
  | 'variants'
  | 'options'
  | 'availability'
  | 'stock'
  | 'bestseller'
  | 'isNew'
  | 'season'
  | 'signature'
  | 'dietary'
  | 'leadDays'
  | 'notes'
  | 'ingredients'
>;
export const toCard = ({
  slug,
  name,
  short,
  dept,
  category,
  photos,
  variants,
  options,
  availability,
  stock,
  bestseller,
  isNew,
  season,
  signature,
  dietary,
  leadDays,
  notes,
  ingredients,
}: Product): CardProduct => ({
  slug,
  name,
  short,
  dept,
  category,
  photos: photos.slice(0, 2),
  variants,
  options: options.map((o) => (o.kind === 'assortment' ? { ...o, pieces: [] } : o)),
  availability,
  stock,
  bestseller,
  isNew,
  season,
  signature,
  dietary,
  leadDays,
  notes,
  ingredients,
});
export const gone = (p: { availability: string; stock: number | null }) =>
  p.availability === 'soldout' || p.stock === 0;

/** The frame says which room it came from: an arch for the bakery, a cabinet for candy, a scoop for ice cream. */
export function Card({
  p,
  categoryName,
  currency,
  locale,
  sizes = '(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 320px',
  first,
}: {
  p: CardProduct;
  categoryName?: string;
  currency: string;
  locale: string;
  sizes?: string;
  first?: boolean;
}) {
  const only = p.variants.length === 1 && !p.options.length ? p.variants[0] : null,
    out = gone(p),
    tag = out
      ? 'Sold out'
      : p.season
        ? p.season
        : p.isNew
          ? 'New'
          : p.bestseller
            ? 'Bestseller'
            : p.leadDays
              ? 'Made to order'
              : null;
  return (
    <article className="card" data-room={p.dept}>
      <Link href={`/products/${p.slug}`} className="card-pic" tabIndex={-1} aria-hidden="true">
        <Pic photo={p.photos[0]} sizes={sizes} first={first} />
        {tag && <span className={`tag ${out ? 'cocoa' : ''}`}>{tag}</span>}
      </Link>
      <div className="card-text">
        {categoryName && <p className="cat">{categoryName}</p>}
        <h3>
          <Link href={`/products/${p.slug}`}>{p.name}</Link>
        </h3>
        <p className="small quiet">{p.short}</p>
        {p.dietary.length > 0 && (
          <p className="row">
            {p.dietary.map((d) => (
              <span className="tag room" key={d.label}>
                {d.label}
              </span>
            ))}
          </p>
        )}
      </div>
      <div className="card-buy">
        <b className="num">
          {p.variants.length > 1 && <small>from </small>}
          {money(fromPrice(p.variants), currency, locale)}
        </b>
        {out ? (
          <Link className="btn soft sm" href={`/products/${p.slug}`}>
            Details<span className="sr">: {p.name}</span>
          </Link>
        ) : only ? (
          <Add small label="Add" name={p.name} line={{ slug: p.slug, variant: only.id, qty: 1, options: {} }} />
        ) : (
          <Link className="btn soft sm" href={`/products/${p.slug}`}>
            Choose<span className="sr">: {p.name}</span>
          </Link>
        )}
      </div>
    </article>
  );
}
