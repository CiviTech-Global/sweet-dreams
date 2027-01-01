import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/icons';
import { OrderWatch } from '@/components/order-watch';
import { money, time12 } from '@/lib/shop';
import type { OrderStatus } from '@/lib/types';
import { orderByToken } from '@/server/orders';
export const metadata: Metadata = { title: 'Your order', robots: { index: false }, referrer: 'no-referrer' };
const words: Record<OrderStatus, [string, string]> = {
  awaiting_payment: [
    'Waiting for your payment',
    'Your order is held for about half an hour while you pay. This page updates by itself once Stripe confirms it.',
  ],
  placed: ['Thank you. We have your order', 'The shop will confirm it shortly.'],
  confirmed: ['Your order is confirmed', 'We will start on it in good time.'],
  ready: ['It is ready', 'Everything is packed and waiting.'],
  completed: ['Enjoy every bite', 'This order is complete.'],
  cancelled: [
    'This order was cancelled',
    'If you paid by card or did not expect this, please contact us with the order number.',
  ],
};
const steps: OrderStatus[] = ['placed', 'confirmed', 'ready', 'completed'];
export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const r = await orderByToken((await params).token);
  if (!r) notFound();
  const { order: o, items } = r,
    [title, text] = words[o.status],
    fmt = (n: number) => money(n, o.currency),
    at = steps.indexOf(o.status);
  return (
    <section className="wrap section tight narrow">
      <p className="script">Order {o.number}</p>
      <h1 className="solo">{title}</h1>
      <p className="lead">{text}</p>
      {o.status === 'awaiting_payment' && <OrderWatch token={o.token} />}
      {at >= 0 && (
        <ol className="progress">
          {steps.map((s, i) => (
            <li key={s} className={i <= at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}>
              {i <= at && <Icon name="check" size={18} />}
              {
                {
                  placed: 'Received',
                  confirmed: 'Confirmed',
                  ready: 'Ready',
                  completed: o.method === 'pickup' ? 'Collected' : 'Delivered',
                }[s as 'placed']
              }
            </li>
          ))}
        </ol>
      )}
      <div className="label-card">
        <h2>{o.method === 'pickup' ? 'Collection' : 'Delivery'}</h2>
        <p>
          {new Intl.DateTimeFormat('en', { dateStyle: 'full', timeZone: 'UTC' }).format(
            new Date(`${o.date}T00:00:00Z`),
          )}
          , from {time12(o.time)}
        </p>
        {o.address && (
          <p>
            {o.address}, {o.postcode}
          </p>
        )}
        <h2>What you ordered</h2>
        <ul className="mini">
          {items.map((i) => (
            <li key={i.line}>
              <span>
                {i.qty} × {i.name}
                <small>{[i.variant, ...i.options.map((x) => `${x.label}: ${x.value}`)].join(' · ')}</small>
              </span>
              <b>{fmt(i.total)}</b>
            </li>
          ))}
        </ul>
        <dl className="totals">
          {(
            [
              ['Packaging', o.packaging],
              ['Delivery', o.delivery],
              ['Tax', o.tax],
            ] as const
          )
            .filter(([, n]) => n > 0)
            .map(([l, n]) => (
              <div key={l}>
                <dt>{l}</dt>
                <dd>{fmt(n)}</dd>
              </div>
            ))}
          <div className="grand">
            <dt>
              {o.paidAt
                ? 'Paid by card'
                : o.payment === 'counter' && o.status !== 'cancelled'
                  ? 'To pay at the counter'
                  : 'Total'}
            </dt>
            <dd>{fmt(o.total)}</dd>
          </div>
        </dl>
      </div>
      <p className="small quiet">
        Keep this page's address. It is the only way back to your order without contacting us.
      </p>
      <div className="row">
        <Link className="btn" href="/menu">
          Back to the menu
        </Link>
        <Link className="link" href="/contact">
          Contact us
        </Link>
      </div>
    </section>
  );
}
