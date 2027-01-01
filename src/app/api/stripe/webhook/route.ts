import { cardsReady } from '@/server/env';
import { json } from '@/server/http';
import { log } from '@/server/log';
import { cancel, markPaid } from '@/server/orders';
import { readEvent } from '@/server/payments';
/** The only place an order becomes paid. Every event must carry Stripe's signature. */
export async function POST(req: Request) {
  if (!cardsReady) return json({ error: 'Card payments are not configured.' }, 503);
  let event;
  try {
    event = readEvent(await req.text(), req.headers.get('stripe-signature') ?? '');
  } catch {
    log.warn('webhook_bad_signature');
    return json({ error: 'Bad signature' }, 400);
  }
  try {
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      const s = event.data.object,
        id = s.metadata?.order;
      if (id && s.payment_status === 'paid') await markPaid(id, s.id);
    }
    if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
      const id = event.data.object.metadata?.order;
      if (id) await cancel(id, 'the card payment was not completed', 'Stripe', 'awaiting_payment');
    }
    return json({ received: true });
  } catch (e) {
    log.error('webhook_failed', e, { type: event.type });
    return json({ error: 'Try again' }, 500);
  }
}
