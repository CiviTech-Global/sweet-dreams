'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { preview } from '@/lib/preview';

export type Errors = Record<string, string>;
/** Sends to the server, then puts the cursor on the first field that needs attention. */
export function useSend<T>(url: string) {
  const [errors, set] = useState<Errors>({}),
    [failed, fail] = useState(''),
    [busy, work] = useState(false),
    form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (Object.keys(errors).length) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);
  const send = async (body: unknown): Promise<{ ok: true; data: T } | { ok: false; data: Record<string, unknown> }> => {
    if (preview) {
      fail('This is a preview, so nothing was sent.');
      return { ok: false, data: {} };
    }
    work(true);
    fail('');
    set({});
    try {
      const raw = body instanceof FormData,
        r = await fetch(url, {
          method: 'POST',
          headers: raw ? undefined : { 'Content-Type': 'application/json' },
          body: raw ? body : JSON.stringify(body),
        }),
        data = await r.json().catch(() => ({}));
      if (r.ok) return { ok: true, data };
      const fields = (data.fields ?? {}) as Errors;
      set(fields);
      fail(data.error ?? 'That did not go through. Please try again.');
      return { ok: false, data };
    } catch {
      fail('We could not reach the shop. Check your connection and try again. Nothing was sent.');
      return { ok: false, data: {} };
    } finally {
      work(false);
    }
  };
  return { send, errors, failed, busy, form, fail };
}
/** Said before anyone starts typing, not after. */
export const Unsent = () =>
  preview && <p className="notice">This is a preview. You can try the form, but nothing you type is sent.</p>;
type Common = { name: string; label: string; errors: Errors; hint?: ReactNode; optional?: boolean };
type FieldProps = Common &
  (
    | ({ as?: 'input' } & React.InputHTMLAttributes<HTMLInputElement>)
    | ({ as: 'textarea' } & React.TextareaHTMLAttributes<HTMLTextAreaElement>)
    | ({ as: 'select'; children: ReactNode } & React.SelectHTMLAttributes<HTMLSelectElement>)
  );
export function Field({ name, label, errors, hint, optional, as: Tag = 'input', ...rest }: FieldProps) {
  const bad = errors[name],
    id = `f-${name}`,
    about = [hint && `${id}-h`, bad && `${id}-e`].filter(Boolean).join(' ') || undefined,
    El = Tag as 'input';
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {optional && <span className="quiet"> optional</span>}
      </label>
      <El
        id={id}
        name={name}
        aria-invalid={bad ? true : undefined}
        aria-describedby={about}
        aria-required={!optional}
        {...(rest as React.InputHTMLAttributes<HTMLInputElement>)}
      />
      {hint && (
        <span className="hint" id={`${id}-h`}>
          {hint}
        </span>
      )}
      {bad && (
        <span className="err" id={`${id}-e`}>
          {bad}
        </span>
      )}
    </div>
  );
}
