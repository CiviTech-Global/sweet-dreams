'use client';
import { useSyncExternalStore } from 'react';
import { openNow, shopNow, weekday } from '@/lib/schedule';
import type { Settings } from '@/lib/types';
const still = () => () => {};
/** Today's weekday at the shop. Starts from what the page was built with, then corrects itself in the browser. */
export const useToday = (timezone: string, built: number) =>
  useSyncExternalStore(
    still,
    () => weekday(shopNow(timezone).date),
    () => built,
  );
export function OpenNow({ s, built }: { s: Settings; built: boolean }) {
  const open = useSyncExternalStore(
    still,
    () => openNow(s),
    () => built,
  );
  return <>{open ? 'We are open right now.' : 'We are closed at the moment.'}</>;
}
