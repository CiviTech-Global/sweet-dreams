import { and, count, eq, notInArray, sql } from 'drizzle-orm';
import Link from 'next/link';
import { currentStaff } from '@/server/auth';
import { shop } from '@/server/catalog';
import { database } from '@/server/db';
import { cardsReady, env } from '@/server/env';
import { shopNow } from '@/lib/schedule';
import { inquiries, messages, orders } from '@/server/schema';
export default async function Overview() {
  const db = await database(),
    { settings: s, products } = await shop(),
    today = shopNow(s.timezone).date,
    one = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0,
    u = await currentStaff();
  const [open, due, asks, mail] = await Promise.all([
    one(db.select({ n: count() }).from(orders).where(eq(orders.status, 'placed'))),
    one(
      db
        .select({ n: count() })
        .from(orders)
        .where(and(eq(orders.date, today), notInArray(orders.status, ['cancelled', 'completed', 'awaiting_payment']))),
    ),
    one(db.select({ n: count() }).from(inquiries).where(eq(inquiries.status, 'new'))),
    one(
      db
        .select({ n: count() })
        .from(messages)
        .where(sql`not ${messages.handled}`),
    ),
  ]);
  const todo = [
    [s.ordering.open, 'Online ordering is switched on'],
    [!s.sample, 'Sample products, prices and recipes replaced, preview notice off'],
    [Boolean(s.store.address && s.store.phone && s.store.email), 'Address, phone and email entered'],
    [s.store.lat !== null, 'Map position entered'],
    [cardsReady, 'Card payments connected'],
    [Boolean(env.SMTP_URL && env.MAIL_FROM), 'Email connected'],
  ] as const;
  return (
    <>
      <h1>Hello, {u?.name}</h1>
      <ul className="tally">
        <li>
          <Link href="/admin/orders">
            <b>{open}</b> orders to confirm
          </Link>
        </li>
        <li>
          <Link href="/admin/orders">
            <b>{due}</b> orders due today
          </Link>
        </li>
        <li>
          <Link href="/admin/inquiries">
            <b>{asks}</b> new custom requests
          </Link>
        </li>
        <li>
          <Link href="/admin/messages">
            <b>{mail}</b> messages to answer
          </Link>
        </li>
        <li>
          <Link href="/admin/products">
            <b>{products.filter((p) => p.availability === 'soldout' || p.stock === 0).length}</b> products sold out
          </Link>
        </li>
      </ul>
      <section className="panel">
        <h2>Before you open</h2>
        <ul className="todo">
          {todo.map(([done, t]) => (
            <li key={t} className={done ? 'done' : ''}>
              <span>{done ? 'Done' : 'To do'}</span>
              {t}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
