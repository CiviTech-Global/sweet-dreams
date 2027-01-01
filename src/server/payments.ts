import 'server-only';
import Stripe from 'stripe';
import { cardsReady, env } from './env';
import type { orderItems, orders } from './schema';

type Order = typeof orders.$inferSelect;
type Item = typeof orderItems.$inferSelect;
let client: Stripe | undefined;
const stripe = () => (client ??= new Stripe(env.STRIPE_SECRET_KEY!, { maxNetworkRetries: 2, timeout: 15_000 }));

/** Opens Stripe's own payment page. Card details never touch this site. The same order always gives the same session. */
export async function startPayment(order: Order, items: Item[]): Promise<string> {
  if (!cardsReady) throw new Error('Stripe is not configured');
  const row = (name: string, amount: number, quantity = 1, description?: string) => ({
    quantity,
    price_data: {
      currency: order.currency.toLowerCase(),
      unit_amount: amount,
      product_data: { name, ...(description ? { description: description.slice(0, 400) } : {}) },
    },
  });
  const extra = (
    [
      ['Packaging', order.packaging],
      ['Delivery', order.delivery],
      ['Tax', order.tax],
    ] as const
  )
    .filter(([, n]) => n > 0)
    .map(([l, n]) => row(l, n));
  const s = await stripe().checkout.sessions.create(
    {
      mode: 'payment',
      client_reference_id: order.id,
      customer_email: order.email,
      metadata: { order: order.id },
      expires_at: Math.floor(order.createdAt.getTime() / 1000) + 32 * 60,
      line_items: [
        ...items.map((i) =>
          row(`${i.name}, ${i.variant}`, i.unit, i.qty, i.options.map((o) => `${o.label}: ${o.value}`).join('. ')),
        ),
        ...extra,
      ],
      success_url: `${env.SITE_URL}/order/${order.token}`,
      cancel_url: `${env.SITE_URL}/order/${order.token}`,
    },
    { idempotencyKey: `order-${order.id}` },
  );
  if (!s.url) throw new Error('Stripe returned no payment page');
  return s.url;
}
export const readEvent = (body: string, signature: string) =>
  stripe().webhooks.constructEvent(body, signature, env.STRIPE_WEBHOOK_SECRET!);
