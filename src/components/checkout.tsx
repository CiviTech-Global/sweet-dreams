'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { money } from '@/lib/shop';
import type { Method, Quote, Settings } from '@/lib/types';
import { Empty, Lines } from './basket';
import { cart, useCart } from './cart';
import { Field, useSend } from './form';
import { useQuote } from './use-quote';

const Totals = ({ q, fmt, method }: { q: Quote; fmt: (n: number) => string; method: Method }) => (
  <dl className="totals">
    <div>
      <dt>Subtotal</dt>
      <dd>{fmt(q.subtotal)}</dd>
    </div>
    {q.packaging > 0 && (
      <div>
        <dt>Packaging</dt>
        <dd>{fmt(q.packaging)}</dd>
      </div>
    )}
    {method === 'delivery' && (
      <div>
        <dt>Delivery{q.zone ? `, ${q.zone.toLowerCase()}` : ''}</dt>
        <dd>{q.delivery === null ? 'Enter a postcode' : fmt(q.delivery)}</dd>
      </div>
    )}
    <div>
      <dt>{q.taxLabel}</dt>
      <dd>{fmt(q.tax)}</dd>
    </div>
    <div className="grand">
      <dt>Total</dt>
      <dd>{fmt(q.total)}</dd>
    </div>
  </dl>
);

export function CartPage({ currency, locale }: { currency: string; locale: string }) {
  const lines = useCart(),
    { quote, failed, retry } = useQuote(lines, 'pickup', '', lines.length > 0),
    fmt = (n: number) => money(n, currency, locale),
    q = quote?.lines.length === lines.length ? quote : null;
  if (!lines.length) return <Empty />;
  if (!q)
    return failed ? (
      <p className="notice bad">
        The basket could not be priced.{' '}
        <button type="button" className="link" onClick={retry}>
          Try again
        </button>
      </p>
    ) : (
      <p role="status">Checking prices…</p>
    );
  return (
    <div className="checkout">
      <div>
        <Lines quote={q} lines={lines.length} fmt={fmt} />
      </div>
      <aside className="summary">
        <h2>Summary</h2>
        <Totals q={q} fmt={fmt} method="pickup" />
        {q.problems
          .filter((p) => p.line === undefined)
          .map((p) => (
            <p className="err" key={p.message}>
              {p.message}
            </p>
          ))}
        <Link className="btn wide" href="/checkout">
          Go to checkout
        </Link>
        <Link className="link" href="/menu">
          Keep looking
        </Link>
      </aside>
    </div>
  );
}

export function Checkout({
  currency,
  locale,
  zones,
}: {
  currency: string;
  locale: string;
  zones: Settings['ordering']['zones'];
}) {
  const lines = useCart(),
    router = useRouter(),
    fmt = (n: number) => money(n, currency, locale),
    [method, choose] = useState<Method>('pickup'),
    [postcode, locate] = useState(''),
    [date, setDate] = useState(''),
    [time, setTime] = useState(''),
    [pay, payBy] = useState<'card' | 'counter' | ''>(''),
    [leaving, leave] = useState(false);
  const {
      quote,
      failed: unpriced,
      busy: pricing,
      set,
      retry,
    } = useQuote(lines, method, method === 'delivery' ? postcode : '', lines.length > 0),
    { send, errors, failed, busy, form } = useSend<{ token: string; payUrl: string | null }>('/api/orders'),
    request = useRef('');
  const q = quote?.lines.length === lines.length ? quote : null,
    day = q?.days.find((d) => d.date === date) ?? q?.days[0],
    slot = day?.slots.find((s) => s.time === time) ?? day?.slots[0],
    payment = q?.payments.find((p) => p === pay) ?? q?.payments[0];
  // A changed basket is a new order; a repeated click on the same one is not.
  const key = JSON.stringify([lines, method, date, time]);
  useEffect(() => {
    request.current = crypto.randomUUID();
  }, [key]);
  if (leaving)
    return (
      <p role="status" className="lead">
        Opening your order…
      </p>
    );
  if (!lines.length) return <Empty />;
  if (!q)
    return unpriced ? (
      <p className="notice bad">
        Checkout could not load prices.{' '}
        <button type="button" className="link" onClick={retry}>
          Try again
        </button>
      </p>
    ) : (
      <p role="status">Checking prices and times…</p>
    );
  const stop = !q.open
    ? 'Online ordering is not open yet, so this order cannot be placed. You can still try the basket, times and totals.'
    : !q.payments.length
      ? 'No way to pay has been connected yet, so orders cannot be placed.'
      : (q.problems[0]?.message ?? '');
  return (
    <form
      className="checkout"
      ref={form}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (stop || !day || !slot || !payment) return;
        const d = Object.fromEntries(new FormData(e.currentTarget));
        const r = await send({
          requestId: request.current,
          lines,
          method,
          payment,
          expected: q.total,
          date: day.date,
          time: slot.time,
          name: d.name,
          email: d.email,
          phone: d.phone,
          address: d.address ?? '',
          postcode: method === 'delivery' ? postcode : '',
          notes: d.notes ?? '',
        });
        if (r.ok) {
          leave(true);
          cart.clear();
          if (r.data.payUrl) location.assign(r.data.payUrl);
          else router.push(`/order/${r.data.token}`);
        } else {
          if (r.data.quote) set(r.data.quote as Quote);
          if (r.data.error && !r.data.fields) request.current = crypto.randomUUID();
        }
      }}
    >
      <div className="form">
        {!q.open && (
          <p className="notice">
            <b>Ordering is not switched on yet.</b> Prices, times and totals below are calculated for real, but nothing
            can be ordered or charged.
          </p>
        )}
        <fieldset className="step">
          <legend>
            <h2>How would you like it?</h2>
          </legend>
          <div className="picks big">
            {q.methods.map((m) => (
              <label className="pick" key={m}>
                <input type="radio" name="how" checked={method === m} onChange={() => choose(m)} />
                <span>{m === 'pickup' ? 'Collect from the shop' : 'Local delivery'}</span>
              </label>
            ))}
          </div>
          {method === 'delivery' && (
            <div className="form">
              <Field name="address" label="Delivery address" errors={errors} autoComplete="street-address" />
              <Field
                name="postcode"
                label="Postcode"
                errors={errors}
                autoComplete="postal-code"
                value={postcode}
                onChange={(e) => locate((e.target as HTMLInputElement).value)}
                hint={`We deliver to postcodes starting ${zones.flatMap((z) => z.prefixes).join(', ')}.`}
              />
            </div>
          )}
        </fieldset>
        <fieldset className="step">
          <legend>
            <h2>{method === 'pickup' ? 'When will you collect?' : 'When should it arrive?'}</h2>
          </legend>
          {day ? (
            <div className="two">
              <div className="field">
                <label htmlFor="day">Day</label>
                <select
                  id="day"
                  value={day.date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setTime('');
                  }}
                >
                  {q.days.map((d) => (
                    <option key={d.date} value={d.date}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="time">Time</label>
                <select id="time" value={slot?.time} onChange={(e) => setTime(e.target.value)}>
                  {day.slots.map((s) => (
                    <option key={s.time} value={s.time}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <p>There are no times that suit everything in this basket.</p>
          )}
        </fieldset>
        <fieldset className="step">
          <legend>
            <h2>Your details</h2>
          </legend>
          <div className="form">
            <Field name="name" label="Name" errors={errors} autoComplete="name" />
            <div className="two">
              <Field name="email" label="Email" type="email" errors={errors} autoComplete="email" />
              <Field
                name="phone"
                label="Phone"
                type="tel"
                errors={errors}
                autoComplete="tel"
                hint="In case we have a question about the order."
              />
            </div>
            <Field name="notes" as="textarea" label="Notes for the shop" optional errors={errors} rows={3} />
          </div>
        </fieldset>
        {q.payments.length > 0 && (
          <fieldset className="step">
            <legend>
              <h2>Payment</h2>
            </legend>
            <div className="picks big">
              {q.payments.map((p) => (
                <label className="pick" key={p}>
                  <input type="radio" name="pay" checked={payment === p} onChange={() => payBy(p)} />
                  <span>{p === 'card' ? 'Pay by card now' : 'Pay at the counter'}</span>
                </label>
              ))}
            </div>
            {payment === 'card' && (
              <p className="small quiet">You will pay on Stripe's secure page. Card details never reach this site.</p>
            )}
          </fieldset>
        )}
      </div>
      <aside className="summary">
        <h2>Your order</h2>
        <ul className="mini">
          {q.lines.map((l, i) => (
            <li key={i}>
              <span>
                {l.qty} × {l.name}
                <small>{l.variantName}</small>
              </span>
              <b>{fmt(l.total)}</b>
            </li>
          ))}
        </ul>
        <Link className="link" href="/cart">
          Change the basket
        </Link>
        <Totals q={q} fmt={fmt} method={method} />
        {stop && (
          <p className="notice" role="status">
            {stop}
          </p>
        )}
        {failed && (
          <p className="notice bad" role="alert">
            {failed}
          </p>
        )}
        <button className="btn wide" disabled={busy || pricing || Boolean(stop) || q.delivery === null}>
          {busy
            ? 'Placing your order…'
            : payment === 'card'
              ? `Continue to payment, ${fmt(q.total)}`
              : `Place order, ${fmt(q.total)}`}
        </button>
        <p className="small quiet">
          By ordering you accept our <Link href="/legal/terms">terms</Link>. Please read the{' '}
          <Link href="/legal/allergens">allergen information</Link>.
        </p>
      </aside>
    </form>
  );
}
