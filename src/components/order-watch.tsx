'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
/** While a card payment is being confirmed, asks the server every few seconds and refreshes when it changes. */
export function OrderWatch({ token }: { token: string }) {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const t = setInterval(async () => {
      if (++n > 40) clearInterval(t);
      const r = await fetch(`/api/orders/${token}`).catch(() => null);
      if (r?.ok && (await r.json()).status !== 'awaiting_payment') {
        clearInterval(t);
        router.refresh();
      }
    }, 3000);
    return () => clearInterval(t);
  }, [token, router]);
  return null;
}
