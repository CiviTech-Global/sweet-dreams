'use client';
import { useSearchParams } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';
import { BUDGETS, EVENTS } from '@/lib/shop';
import { Field, Unsent, useSend } from './form';

export function Inquiry({ currency }: { currency: string }) {
  const { send, errors, failed, busy, form, fail } = useSend<{ number: number; emailed: boolean }>('/api/inquiries'),
    [done, finish] = useState<{ number: number; emailed: boolean } | null>(null),
    asked = useSearchParams().get('for'),
    [files, pick] = useState<File[]>([]),
    tomorrow = useSyncExternalStore(
      () => () => {},
      () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
      () => undefined,
    );
  if (done)
    return (
      <div className="notice good big" role="status" tabIndex={-1} ref={(e) => e?.focus()}>
        <h3>Request {done.number} is with us</h3>
        <p>
          We will read it and reply with questions or a quotation. Nothing is booked and nothing is charged until you
          have agreed to it.
          {done.emailed
            ? ' A copy is on its way to your email.'
            : ' Please note the request number in case you call us.'}
        </p>
      </div>
    );
  return (
    <form
      className="form"
      ref={form}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        d.delete('files');
        files.forEach((f) => d.append('files', f));
        const r = await send(d);
        if (r.ok) finish(r.data);
      }}
    >
      <Unsent />
      <div className="two">
        <Field name="name" label="Your name" errors={errors} autoComplete="name" />
        <Field name="email" label="Email" type="email" errors={errors} autoComplete="email" />
      </div>
      <div className="two">
        <Field name="phone" label="Phone" type="tel" errors={errors} autoComplete="tel" />
        <Field
          name="event"
          as="select"
          label="What is it for?"
          errors={errors}
          defaultValue={EVENTS.find((x) => x === asked) ?? ''}
        >
          <option value="" disabled>
            Choose the occasion
          </option>
          {EVENTS.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Field>
      </div>
      <div className="two">
        <Field name="date" label="Date of the event" type="date" min={tomorrow} errors={errors} />
        <Field name="guests" label="Number of guests" type="number" inputMode="numeric" min={1} errors={errors} />
      </div>
      <Field
        name="product"
        label="What would you like?"
        errors={errors}
        placeholder="Three-tier cake, 40 cupcakes, a sweet table…"
      />
      <Field
        name="flavours"
        label="Flavours you love"
        optional
        errors={errors}
        placeholder="Lemon and raspberry, dark chocolate…"
      />
      <Field
        name="design"
        as="textarea"
        label="Describe the design"
        errors={errors}
        hint="Colours, theme, flowers, lettering, anything you picture."
        rows={4}
      />
      <div className="field">
        <label htmlFor="files">
          Reference pictures <span className="quiet">optional</span>
        </label>
        <div className="drop">
          <input
            id="files"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            aria-describedby="files-h"
            onChange={(e) => {
              const l = [...(e.target.files ?? [])],
                big = l.find((f) => f.size > 8_000_000);
              if (l.length > 4 || big) {
                fail(big ? `${big.name} is larger than 8 MB.` : 'You can add up to 4 pictures.');
                e.target.value = '';
                pick([]);
              } else {
                fail('');
                pick(l);
              }
            }}
          />
          {files.length > 0 && <p className="small">{files.map((f) => f.name).join(', ')}</p>}
        </div>
        <span className="hint" id="files-h">
          Up to 4 JPG, PNG or WebP files, 8 MB each. Only the shop's staff can see them.
        </span>
      </div>
      <Field name="budget" as="select" label={`Budget, in ${currency}`} errors={errors} defaultValue="">
        <option value="" disabled>
          Choose a range
        </option>
        {BUDGETS.map((b) => (
          <option key={b}>{b}</option>
        ))}
      </Field>
      <Field
        name="extra"
        as="textarea"
        label="Anything else?"
        optional
        errors={errors}
        hint="Allergies, delivery, venue access, timings."
        rows={3}
      />
      <p className="notice">
        This is a request, not an order. We confirm the date and send a quotation first, and you pay only after you
        accept it.
      </p>
      {failed && (
        <p className="notice bad" role="alert">
          {failed}
        </p>
      )}
      <button className="btn" disabled={busy}>
        {busy ? 'Sending…' : 'Send the request'}
      </button>
    </form>
  );
}
