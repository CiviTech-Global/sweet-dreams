import { desc, eq, inArray } from 'drizzle-orm';
import Link from 'next/link';
import { OrderActions } from '@/components/admin/actions';
import { money, time12 } from '@/lib/shop';
import type { OrderStatus } from '@/lib/types';
import { database } from '@/server/db';
import { nextSteps } from '@/server/orders';
import { orderEvents, orderItems, orders } from '@/server/schema';
export const metadata = { title: 'Orders' };
const all: OrderStatus[] = ['placed', 'confirmed', 'ready', 'completed', 'cancelled', 'awaiting_payment'];
export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const q = await searchParams,
    status = all.find((s) => s === q.status),
    page = Math.max(1, Number(q.page) || 1),
    db = await database(),
    rows = await db
      .select()
      .from(orders)
      .where(status ? eq(orders.status, status) : undefined)
      .orderBy(desc(orders.createdAt))
      .limit(26)
      .offset((page - 1) * 25),
    list = rows.slice(0, 25),
    ids = list.map((o) => o.id);
  const [items, events] = ids.length
      ? await Promise.all([
          db.select().from(orderItems).where(inArray(orderItems.orderId, ids)).orderBy(orderItems.line),
          db.select().from(orderEvents).where(inArray(orderEvents.orderId, ids)).orderBy(orderEvents.id),
        ])
      : [[], []],
    link = (n: number) => `/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), page: String(n) })}`;
  return (
    <>
      <h1>Orders</h1>
      <nav className="tabs" aria-label="Order status">
        <Link href="/admin/orders" aria-current={!status ? 'page' : undefined}>
          All
        </Link>
        {all.map((s) => (
          <Link key={s} href={`/admin/orders?status=${s}`} aria-current={status === s ? 'page' : undefined}>
            {s.replace('_', ' ')}
          </Link>
        ))}
      </nav>
      {!list.length && <p>No orders here.</p>}
      {list.map((o) => (
        <article className="panel order" key={o.id}>
          <header>
            <h2>Order {o.number}</h2>
            <span className={`state ${o.status}`}>{o.status.replace('_', ' ')}</span>
            <b>
              {o.method === 'pickup' ? 'Collect' : 'Deliver'} {o.date}, {time12(o.time)}
            </b>
            <b>
              {money(o.total, o.currency)}{' '}
              {o.paidAt ? 'paid' : o.payment === 'counter' ? 'to pay at the counter' : 'not paid'}
            </b>
          </header>
          <div className="two">
            <ul className="plain">
              {items
                .filter((i) => i.orderId === o.id)
                .map((i) => (
                  <li key={i.line}>
                    <b>
                      {i.qty} × {i.name}
                    </b>
                    , {i.variant}
                    {i.options.map((x) => (
                      <small key={x.label}>
                        {x.label}: {x.value}
                      </small>
                    ))}
                  </li>
                ))}
            </ul>
            <div>
              <p>
                {o.name}
                <br />
                <a href={`tel:${o.phone}`}>{o.phone}</a>
                <br />
                <a href={`mailto:${o.email}`}>{o.email}</a>
                {o.address && (
                  <>
                    <br />
                    {o.address}, {o.postcode}
                  </>
                )}
              </p>
              {o.notes && <p className="notice">{o.notes}</p>}
            </div>
          </div>
          <OrderActions id={o.id} next={nextSteps(o.status)} />
          <details>
            <summary>History</summary>
            <ul className="plain small">
              {events
                .filter((e) => e.orderId === o.id)
                .map((e) => (
                  <li key={e.id}>
                    {e.createdAt.toISOString().slice(0, 16).replace('T', ' ')} UTC: {e.event} ({e.actor})
                  </li>
                ))}
            </ul>
          </details>
        </article>
      ))}
      <p className="row">
        {page > 1 && (
          <Link className="btn soft sm" href={link(page - 1)}>
            Newer
          </Link>
        )}
        {rows.length > 25 && (
          <Link className="btn soft sm" href={link(page + 1)}>
            Older
          </Link>
        )}
      </p>
    </>
  );
}
