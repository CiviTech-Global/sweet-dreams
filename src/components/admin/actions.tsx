'use client';
import { useState } from 'react';
import { Note } from './note';
import { useSave } from './use-save';
export function OrderActions({ id, next }: { id: string; next: string[] }) {
  const s = useSave(),
    [sure, ask] = useState(false);
  return (
    <div>
      <div className="row">
        {next
          .filter((n) => n !== 'cancelled')
          .map((n) => (
            <button
              type="button"
              className="btn sm"
              key={n}
              disabled={s.busy}
              onClick={() => s.save(`/api/admin/orders/${id}`, 'PATCH', { status: n })}
            >
              Mark {n}
            </button>
          ))}
        {next.includes('cancelled') &&
          (sure ? (
            <>
              <button
                type="button"
                className="btn sm"
                onClick={() =>
                  s.save(`/api/admin/orders/${id}`, 'PATCH', { status: 'cancelled' }).then(() => ask(false))
                }
              >
                Yes, cancel it
              </button>
              <button type="button" className="link" onClick={() => ask(false)}>
                Keep it
              </button>
            </>
          ) : (
            <button type="button" className="btn soft sm" onClick={() => ask(true)}>
              Cancel order
            </button>
          ))}
      </div>
      {s.bad && <Note {...s} />}
    </div>
  );
}
export function InquiryActions({ id, status, note }: { id: string; status: string; note: string }) {
  const s = useSave();
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        s.save(`/api/admin/inquiries/${id}`, 'PATCH', Object.fromEntries(new FormData(e.currentTarget)));
      }}
    >
      <div className="field">
        <label htmlFor={`s-${id}`}>Status</label>
        <select id={`s-${id}`} name="status" defaultValue={status}>
          {['new', 'quoted', 'agreed', 'closed'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`n-${id}`}>Private note</label>
        <textarea id={`n-${id}`} name="staffNote" rows={3} defaultValue={note} />
      </div>
      <div className="row">
        <button className="btn sm" disabled={s.busy}>
          Save
        </button>
      </div>
      <Note {...s} />
    </form>
  );
}
export function Handled({ id, done }: { id: string; done: boolean }) {
  const s = useSave();
  return (
    <button
      type="button"
      className="btn soft sm"
      disabled={s.busy}
      onClick={() => s.save(`/api/admin/messages/${id}`, 'PATCH', { handled: !done })}
    >
      {done ? 'Mark as not done' : 'Mark as done'}
    </button>
  );
}
export function QuickStock({
  id,
  name,
  availability,
  stock,
}: {
  id: string;
  name: string;
  availability: string;
  stock: number | null;
}) {
  const s = useSave();
  return (
    <span className="row">
      <label className="sr" htmlFor={`a-${id}`}>
        Availability of {name}
      </label>
      <select
        id={`a-${id}`}
        value={availability}
        disabled={s.busy}
        onChange={(e) => s.save(`/api/admin/products/${id}`, 'PATCH', { availability: e.target.value })}
      >
        {[
          ['available', 'Available'],
          ['preorder', 'Pre-order'],
          ['soldout', 'Sold out'],
          ['hidden', 'Hidden'],
        ].map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <label className="sr" htmlFor={`q-${id}`}>
        Stock of {name}
      </label>
      <input
        id={`q-${id}`}
        type="number"
        min={0}
        placeholder="No limit"
        defaultValue={stock ?? ''}
        key={stock}
        onBlur={(e) => {
          const v = e.target.value === '' ? null : Number(e.target.value);
          if (v !== stock) s.save(`/api/admin/products/${id}`, 'PATCH', { stock: v });
        }}
      />
      {s.note && <small role="status">{s.note}</small>}
    </span>
  );
}
