'use client';
import { DAYS, time12 } from '@/lib/shop';
import type { Settings } from '@/lib/types';
import { useToday } from './clock';
export function Opening({ s, today: built }: { s: Settings; today: number }) {
  const today = useToday(s.timezone, built);
  return (
    <dl className="hours">
      {[1, 2, 3, 4, 5, 6, 0].map((d) => {
        const h = s.hours[d];
        return (
          <div key={d} className={d === today ? 'now' : ''}>
            <dt>{DAYS[d]}</dt>
            <dd>{h ? `${time12(h.open)} to ${time12(h.close)}` : 'Closed'}</dd>
          </div>
        );
      })}
    </dl>
  );
}
