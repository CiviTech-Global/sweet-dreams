import { json, Refusal, route } from '@/server/http';
import { orderByToken } from '@/server/orders';
/** Lets the confirmation page notice when Stripe has confirmed a payment. */
export const GET = route<{ token: string }>({ limit: 60 }, async (_req, { params }) => {
  const r = await orderByToken(params.token);
  if (!r) throw new Refusal(404, 'Order not found.');
  return json({ status: r.order.status, paid: Boolean(r.order.paidAt) });
});
