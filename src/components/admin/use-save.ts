'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
export function useSave() {
  const router = useRouter(),
    [state, set] = useState<{ busy: boolean; note: string; bad: boolean; fields: Record<string, string> }>({
      busy: false,
      note: '',
      bad: false,
      fields: {},
    });
  const save = async (url: string, method: string, body?: unknown) => {
    set({ busy: true, note: '', bad: false, fields: {} });
    try {
      const r = await fetch(url, {
          method,
          headers: body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
          body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
        }),
        d = await r.json().catch(() => ({}));
      set({ busy: false, note: r.ok ? 'Saved' : (d.error ?? 'Not saved'), bad: !r.ok, fields: d.fields ?? {} });
      if (r.ok) router.refresh();
      return r.ok ? d : null;
    } catch {
      set({ busy: false, note: 'Not saved: the server could not be reached.', bad: true, fields: {} });
      return null;
    }
  };
  return { ...state, save };
}
