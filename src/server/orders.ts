import 'server-only';
import { randomBytes } from 'node:crypto';
import { and, eq, gte, inArray, ne, sql } from 'drizzle-orm';
import { brand } from '@/content/brand';
import { quoteFrom, type QuoteInput } from '@/lib/quote';
import { shopNow } from '@/lib/schedule';
import { money, time12 } from '@/lib/shop';
import type { OrderStatus, Quote } from '@/lib/types';
import { refreshShop, shop } from './catalog';
import { database, type Db } from './db';
import { cardsReady, env } from './env';
import { Refusal } from './http';
import type { OrderInput } from './input';
import { log } from './log';
import { send, toStaff } from './mail';
import { startPayment } from './payments';
import { orderEvents, orderItems, orders, products } from './schema';

async function slotsTaken(db: Db, from: string) {
  const r = await db
    .select({ date: orders.date, time: orders.time, n: sql<number>`count(*)::int` })
    .from(orders)
    .where(and(gte(orders.date, from), ne(orders.status, 'cancelled')))
    .groupBy(orders.date, orders.time);
  return new Map(r.map((x) => [`${x.date} ${x.time}`, x.n]));
}

/** Prices a basket from the live catalogue, settings and bookings. The checkout page and the order itself both use this. */
export async function quote(input: QuoteInput): Promise<Quote> {
  const s = await shop(),
    taken = await slotsTaken(await database(), shopNow(s.settings.timezone).date);
  return quoteFrom(s, input, taken, cardsReady);
}

const note = (db: Db, orderId: string, event: string, actor: string) =>
  db.insert(orderEvents).values({ orderId, event, actor });

/** Stores a real order. Stock and the time slot are claimed in the same transaction, so two people cannot take the last one. */
export async function placeOrder(input: OrderInput) {
  const db = await database(),
    [again] = await db.select().from(orders).where(eq(orders.requestId, input.requestId));
  if (again)
    return {
      token: again.token,
      payUrl: again.status === 'awaiting_payment' ? await startPayment(again, await itemsOf(again.id)) : null,
    }; // a repeated click or retry
  const { settings: s } = await shop();
  if (!s.ordering.open) throw new Refusal(503, 'Online ordering is not open yet, so this order was not placed.');
  refreshShop();
  const q = await quote(input);
  if (q.problems.length) throw new Refusal(409, q.problems[0]!.message, { quote: q });
  if (!q.methods.includes(input.method) || !q.payments.includes(input.payment))
    throw new Refusal(409, 'That way of ordering is not available right now.', { quote: q });
  if (q.delivery === null) throw new Refusal(409, 'We do not deliver to that postcode yet.', { quote: q });
  if (q.total !== input.expected)
    throw new Refusal(409, 'The total has changed since you opened this page. Please check it and try again.', {
      quote: q,
    });
  if (!q.days.find((d) => d.date === input.date)?.slots.some((x) => x.time === input.time))
    throw new Refusal(409, 'That time has just gone. Please choose another.', { quote: q });
  const catalogue = (await shop()).products,
    token = randomBytes(24).toString('base64url');
  const order = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${input.date} ${input.time}`}))`);
    const [twin] = await tx.select().from(orders).where(eq(orders.requestId, input.requestId));
    if (twin) return { ...twin, twin: true }; // the same click arrived twice at once
    const [n] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(orders)
      .where(and(eq(orders.date, input.date), eq(orders.time, input.time), ne(orders.status, 'cancelled')));
    if ((n?.n ?? 0) >= s.ordering.slotCapacity)
      throw new Refusal(409, 'That time has just gone. Please choose another.');
    const need = new Map<string, number>();
    for (const l of q.lines) need.set(l.slug, (need.get(l.slug) ?? 0) + l.qty);
    for (const [slug, qty] of [...need].sort()) {
      const p = catalogue.find((x) => x.slug === slug)!;
      if (p.stock === null) continue;
      const done = await tx
        .update(products)
        .set({ stock: sql`${products.stock} - ${qty}` })
        .where(and(eq(products.id, p.id), gte(products.stock, qty)))
        .returning({ id: products.id });
      if (!done.length) throw new Refusal(409, `${p.name} has just sold out.`);
    }
    const [o] = await tx
      .insert(orders)
      .values({
        token,
        requestId: input.requestId,
        status: input.payment === 'card' ? 'awaiting_payment' : 'placed',
        payment: input.payment,
        method: input.method,
        date: input.date,
        time: input.time,
        name: input.name,
        email: input.email,
        phone: input.phone,
        address: input.method === 'delivery' ? input.address : null,
        postcode: input.method === 'delivery' ? input.postcode : null,
        notes: input.notes,
        currency: s.currency,
        subtotal: q.subtotal,
        packaging: q.packaging,
        delivery: q.delivery!,
        tax: q.tax,
        total: q.total,
      })
      .returning();
    await tx.insert(orderItems).values(
      q.lines.map((l, line) => ({
        orderId: o!.id,
        line,
        productId: catalogue.find((x) => x.slug === l.slug)!.id,
        name: l.name,
        variant: l.variantName,
        options: l.options,
        raw: l.raw,
        qty: l.qty,
        unit: l.unit,
        total: l.total,
      })),
    );
    await note(
      tx as unknown as Db,
      o!.id,
      input.payment === 'card' ? 'Waiting for card payment' : 'Order placed, to be paid at the counter',
      'customer',
    );
    return { ...o!, twin: false };
  });
  if (order.twin)
    return {
      token: order.token,
      payUrl: order.status === 'awaiting_payment' ? await startPayment(order, await itemsOf(order.id)) : null,
    };
  refreshShop();
  log.info('order_stored', { number: order.number, payment: order.payment, total: order.total });
  if (order.payment === 'counter') {
    await announce(order.id);
    return { token, payUrl: null };
  }
  try {
    return { token, payUrl: await startPayment(order, await itemsOf(order.id)) };
  } catch (e) {
    log.error('payment_start_failed', e, { number: order.number });
    await cancel(order.id, 'Card payment could not be started', 'system');
    throw new Refusal(
      502,
      'The card payment page could not be opened, so nothing was ordered or charged. Please try again.',
    );
  }
}

export const itemsOf = async (id: string) =>
  (await database()).select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(orderItems.line);
export async function orderByToken(token: string) {
  if (!/^[\w-]{32}$/.test(token)) return null;
  const [o] = await (await database()).select().from(orders).where(eq(orders.token, token));
  return o ? { order: o, items: await itemsOf(o.id) } : null;
}

/** Tells the customer and the shop, if email is set up. */
async function announce(id: string) {
  const [o] = await (await database()).select().from(orders).where(eq(orders.id, id));
  if (!o) return;
  const items = (await itemsOf(id)).map((i) => `${i.qty} x ${i.name}, ${i.variant}`).join('\n'),
    body = `Order ${o.number}\n${o.method === 'pickup' ? 'Collection' : 'Delivery'}: ${o.date}, ${time12(o.time)}\n\n${items}\n\nTotal ${money(o.total, o.currency)}${o.paidAt ? ', paid by card' : ', to pay at the counter'}`;
  await Promise.all([
    send(
      o.email,
      `Your ${brand.name} order ${o.number}`,
      `Thank you, ${o.name}. We have your order.\n\n${body}\n\nFollow it here: ${env.SITE_URL}/order/${o.token}`,
    ),
    toStaff(`New order ${o.number}`, body),
  ]);
}

/** Called only from Stripe's signed webhook. */
export async function markPaid(id: string, session: string) {
  const db = await database(),
    done = await db
      .update(orders)
      .set({ status: 'placed', paidAt: new Date(), stripeSession: session, updatedAt: new Date() })
      .where(and(eq(orders.id, id), eq(orders.status, 'awaiting_payment')))
      .returning({ id: orders.id });
  if (done.length) {
    await note(db, id, 'Paid by card', 'Stripe');
    await announce(id);
    return;
  }
  const [o] = await db.select().from(orders).where(eq(orders.id, id));
  if (o && !o.paidAt) {
    await db.update(orders).set({ paidAt: new Date(), stripeSession: session }).where(eq(orders.id, id));
    await note(db, id, 'Paid after the order was cancelled: refund or reinstate it', 'Stripe');
    log.warn('paid_after_cancel', { number: o.number });
    await toStaff(
      `Check order ${o.number}`,
      'A card payment arrived after this order had been cancelled. Please refund or reinstate it.',
    );
  }
}

/** Cancels once, and returns the stock it held. */
export async function cancel(id: string, reason: string, actor: string, only?: OrderStatus) {
  const db = await database();
  const done = await db.transaction(async (tx) => {
    const [o] = await tx
      .update(orders)
      .set({ status: 'cancelled', updatedAt: new Date() })
      .where(
        and(
          eq(orders.id, id),
          only ? eq(orders.status, only) : inArray(orders.status, ['awaiting_payment', 'placed', 'confirmed', 'ready']),
        ),
      )
      .returning({ id: orders.id });
    if (!o) return false;
    for (const i of await tx.select().from(orderItems).where(eq(orderItems.orderId, id)))
      if (i.productId)
        await tx
          .update(products)
          .set({ stock: sql`${products.stock} + ${i.qty}` })
          .where(and(eq(products.id, i.productId), sql`${products.stock} is not null`));
    await note(tx as unknown as Db, id, `Cancelled: ${reason}`, actor);
    return true;
  });
  if (done) refreshShop();
  return done;
}

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ['cancelled'],
  placed: ['confirmed', 'cancelled'],
  confirmed: ['ready', 'cancelled'],
  ready: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};
export const nextSteps = (s: OrderStatus) => NEXT[s];
export async function advance(id: string, to: OrderStatus, actor: string) {
  const db = await database(),
    [o] = await db.select().from(orders).where(eq(orders.id, id));
  if (!o) throw new Refusal(404, 'Order not found.');
  if (!NEXT[o.status].includes(to))
    throw new Refusal(409, `An order that is ${o.status.replace('_', ' ')} cannot become ${to}.`);
  if (to === 'cancelled') return void (await cancel(id, 'by the shop', actor));
  const done = await db
    .update(orders)
    .set({ status: to, updatedAt: new Date() })
    .where(and(eq(orders.id, id), eq(orders.status, o.status)))
    .returning({ id: orders.id });
  if (!done.length) throw new Refusal(409, 'Someone else has just changed this order.');
  await note(db, id, `Marked ${to}`, actor);
}
