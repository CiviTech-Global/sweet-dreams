'use client';
import { useState } from 'react';
import { useSend } from './form';
export function Newsletter() {
  const { send, errors, failed, busy, form } = useSend('/api/newsletter'),
    [done, finish] = useState(false);
  if (done)
    return (
      <p className="notice good" role="status">
        You are on the list. We will write when there is something worth tasting.
      </p>
    );
  return (
    <form
      className="letter"
      ref={form}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        if ((await send({ email: d.get('email'), agree: d.get('agree') === 'on' })).ok) finish(true);
      }}
    >
      <div className="field">
        <label htmlFor="news">Email</label>
        <div className="inline">
          <input
            id="news"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'news-e' : undefined}
          />
          <button className="btn" disabled={busy}>
            {busy ? 'Joining…' : 'Join the list'}
          </button>
        </div>
        {errors.email && (
          <span className="err" id="news-e">
            {errors.email}
          </span>
        )}
      </div>
      <label className="check">
        <input type="checkbox" name="agree" aria-invalid={errors.agree ? true : undefined} />
        <span>Yes, email me about new treats, offers and seasonal collections. I can stop at any time.</span>
      </label>
      {errors.agree && <p className="err">{errors.agree}</p>}
      {failed && !Object.keys(errors).length && (
        <p className="err" role="alert">
          {failed}
        </p>
      )}
    </form>
  );
}
