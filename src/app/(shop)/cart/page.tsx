import type { Metadata } from 'next';
import { CartPage } from '@/components/checkout';
import { shop } from '@/server/catalog';
export const metadata: Metadata = { title: 'Your basket', robots: { index: false } };
export default async function Page() {
  const { settings: s } = await shop();
  return (
    <section className="wrap section tight">
      <h1 className="solo">Your basket</h1>
      <CartPage currency={s.currency} locale={s.locale} />
    </section>
  );
}
