'use client';
import { useState } from 'react';
import { Field, Unsent, useSend } from './form';
export function ContactForm() {
  const { send, errors, failed, busy, form } = useSend('/api/messages'),
    [done, finish] = useState(false);
  if (done)
    return (
      <div className="notice good big" role="status">
        <h3>Your message is with us</h3>
        <p>Someone at the shop will read it and reply by email.</p>
      </div>
    );
  return (
    <form
      className="form"
      ref={form}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if ((await send(Object.fromEntries(new FormData(e.currentTarget)))).ok) finish(true);
      }}
    >
      <Unsent />
      <div className="two">
        <Field name="name" label="Your name" errors={errors} autoComplete="name" />
        <Field name="email" label="Email" type="email" errors={errors} autoComplete="email" />
      </div>
      <Field
        name="topic"
        as="select"
        label="What is it about?"
        errors={errors}
        defaultValue="A question about a product"
      >
        {[
          'A question about a product',
          'Allergens and ingredients',
          'An order I placed',
          'Party or bulk order',
          'Something else',
        ].map((t) => (
          <option key={t}>{t}</option>
        ))}
      </Field>
      <Field name="body" as="textarea" label="Your message" errors={errors} rows={5} />
      {failed && (
        <p className="notice bad" role="alert">
          {failed}
        </p>
      )}
      <button className="btn" disabled={busy}>
        {busy ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
