import type { Day, Settings } from '@/lib/types';
import { time12 } from '@/lib/shop';

const minutes = (t: string) => {
  const [h = 0, m = 0] = t.split(':').map(Number);
  return h * 60 + m;
};
const clock = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
export const addDays = (date: string, n: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

/** The shop's own calendar date and minute of the day, wherever the server or the customer is. */
export function shopNow(timezone: string, now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, minute: Number(p.hour) * 60 + Number(p.minute) };
}

export interface Needs {
  leadDays: number;
  bakeDays: number[][];
}

/** Every collection or delivery slot still open: opening hours, closures, notice, cut-off, bake days and capacity all apply. */
export function openDays(s: Settings, needs: Needs, taken: Map<string, number>, now = new Date()): Day[] {
  const { date: today, minute } = shopNow(s.timezone, now),
    o = s.ordering;
  // Made-to-order items need whole days. An order after the cut-off counts as tomorrow's.
  const first = needs.leadDays ? needs.leadDays + (minute >= minutes(o.cutoff) ? 1 : 0) : 0,
    days: Day[] = [];
  for (let i = first; i <= Math.max(o.maxDays, first + 7); i++) {
    const date = addDays(today, i),
      wd = weekday(date),
      h = s.hours[wd];
    if (!h || s.closures.includes(date) || needs.bakeDays.some((b) => b.length && !b.includes(wd))) continue;
    const earliest = minute + o.leadMinutes - i * 1440,
      slots: Day['slots'] = [];
    for (let t = minutes(h.open); t + o.slotMinutes <= minutes(h.close); t += o.slotMinutes) {
      const time = clock(t);
      if (t >= earliest && (taken.get(`${date} ${time}`) ?? 0) < o.slotCapacity)
        slots.push({ time, label: `${time12(time)} to ${time12(clock(t + o.slotMinutes))}` });
    }
    if (slots.length)
      days.push({
        date,
        label: new Intl.DateTimeFormat(s.locale, {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          timeZone: 'UTC',
        }).format(new Date(`${date}T00:00:00Z`)),
        slots,
      });
  }
  return days;
}

export function openNow(s: Settings, now = new Date()) {
  const { date, minute } = shopNow(s.timezone, now),
    h = s.hours[weekday(date)];
  return Boolean(h && !s.closures.includes(date) && minute >= minutes(h.open) && minute < minutes(h.close));
}
