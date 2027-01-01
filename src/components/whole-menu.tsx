import Link from 'next/link';
import { Suspense } from 'react';
import type { Collection } from '@/lib/types';
import { onMenu, shop } from '@/server/catalog';
import { toCard } from './card';
import { Catalogue } from './catalogue';
/** The full catalogue, or one collection of it. */
export async function WholeMenu({ collection: c }: { collection?: Collection }) {
  const { products, categories, settings: s } = await shop(),
    list = products.filter((p) => onMenu(p) && (!c || c.products.includes(p.slug)));
  return (
    <div className="section tight">
      <div className="wrap page-head">
        {c ? (
          <>
            <p>
              <Link className="link" href="/menu">
                The whole menu
              </Link>
            </p>
            <h1>{c.name}</h1>
            <p className="lead">{c.blurb}</p>
          </>
        ) : (
          <>
            <h1>
              The whole <b>menu</b>
            </h1>
            <p className="lead">
              Everything we bake, dip and churn. Filter it, search it, or just scroll until something makes you hungry.
            </p>
          </>
        )}
      </div>
      <Suspense>
        <Catalogue
          all
          heading={c ? c.name : 'All products'}
          products={list.map(toCard)}
          categories={categories}
          currency={s.currency}
          locale={s.locale}
        />
      </Suspense>
    </div>
  );
}
