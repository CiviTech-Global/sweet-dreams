import type { Metadata } from 'next';
import { Checkout } from '@/components/checkout';
import { shop } from '@/server/catalog';
export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };
export default async function Page() {
  const { settings: s } = await shop();
  return (
    <section className="wrap section tight">
      <h1 className="solo">Checkout</h1>
      <Checkout currency={s.currency} locale={s.locale} zones={s.ordering.zones} />
    </section>
  );
}
