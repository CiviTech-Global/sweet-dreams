'use client';
import { useRouter } from 'next/navigation';
import { Field, useSend } from '@/components/form';
export function SignIn() {
  const { send, errors, failed, busy, form } = useSend('/api/admin/session'),
    router = useRouter();
  return (
    <form
      className="form"
      ref={form}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if ((await send(Object.fromEntries(new FormData(e.currentTarget)))).ok) {
          router.push('/admin');
          router.refresh();
        }
      }}
    >
      <Field name="email" label="Email" type="email" errors={errors} autoComplete="username" />
      <Field name="password" label="Password" type="password" errors={errors} autoComplete="current-password" />
      {failed && (
        <p className="notice bad" role="alert">
          {failed}
        </p>
      )}
      <button className="btn" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
export function SignOut() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="link"
      onClick={async () => {
        await fetch('/api/admin/session', { method: 'DELETE' });
        router.push('/admin/login');
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
