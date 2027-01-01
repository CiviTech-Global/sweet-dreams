'use client';
import { useState } from 'react';
import { DAYS } from '@/lib/shop';
import { Card, type CardProduct } from './card';
import { useToday } from './clock';
/** What comes out of the oven on each day of the week. Starts on today, in the shop's own time zone. */
export function Specials({
  items,
  timezone,
  built,
  closed,
  currency,
  locale,
}: {
  items: (CardProduct & { bakeDays: number[] })[];
  timezone: string;
  built: number;
  closed: number[];
  currency: string;
  locale: string;
}) {
  const today = useToday(timezone, built),
    [picked, set] = useState<number | null>(null),
    day = picked ?? today,
    list = items.filter((p) => p.bakeDays.includes(day));
  return (
    <>
      <div className="week" role="group" aria-label="Day of the week">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <button type="button" key={d} aria-pressed={d === day} onClick={() => set(d)}>
            <span>{DAYS[d]!.slice(0, 3)}</span>
            {d === today && <small>today</small>}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {closed.includes(day) ? (
          <p className="lead">The shop is closed on {DAYS[day]}s. The ovens are on again the next morning.</p>
        ) : list.length ? (
          <div className={`grid swap ${list.length % 4 ? 'three' : ''}`} key={day}>
            {list.map((p) => (
              <Card key={p.slug} p={p} currency={currency} locale={locale} />
            ))}
          </div>
        ) : (
          <p className="lead">No extra specials on {DAYS[day]}s, but everything on the daily menu is baked.</p>
        )}
      </div>
    </>
  );
}
