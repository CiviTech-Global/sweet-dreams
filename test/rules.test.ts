import { describe, expect, it } from 'vitest';
import type { CartLine, Product, Settings } from '@/lib/types';
import { priceLine, stockProblems, totals, zoneFor } from '@/lib/pricing';
import { openDays, openNow, shopNow } from '@/lib/schedule';
import { settingsSchema, startingSettings } from '@/server/settings';

const product = (x: Partial<Product> = {}): Product => ({
  id: '1',
  slug: 'cake',
  name: 'Cake',
  dept: 'bakery',
  category: 'cakes',
  short: '',
  description: '',
  ingredients: '',
  allergens: [],
  dietary: [],
  photos: [],
  variants: [
    { id: 'small', name: 'Small', price: 2000 },
    { id: 'large', name: 'Large', price: 3500 },
  ],
  options: [],
  availability: 'available',
  stock: null,
  leadDays: 0,
  pickupOnly: false,
  bakeDays: [],
  bestseller: false,
  isNew: false,
  signature: false,
  season: null,
  flavour: false,
  tint: null,
  notes: [],
  sort: 0,
  ...x,
});
const line = (x: Partial<CartLine> = {}): CartLine => ({ slug: 'cake', variant: 'small', qty: 1, options: {}, ...x });
const settings = (o: Partial<Settings['ordering']> = {}, rest: Partial<Settings> = {}): Settings => ({
  ...startingSettings,
  timezone: 'UTC',
  hours: Array(7).fill({ open: '09:00', close: '12:00' }),
  ordering: {
    ...startingSettings.ordering,
    leadMinutes: 60,
    slotMinutes: 30,
    maxDays: 10,
    slotCapacity: 2,
    cutoff: '15:00',
    ...o,
  },
  ...rest,
});

describe('pricing', () => {
  it('uses the catalogue price for the chosen size and multiplies by quantity', () =>
    expect(priceLine(product(), line({ variant: 'large', qty: 3 })).line).toMatchObject({ unit: 3500, total: 10500 }));
  it('adds paid options and ignores an empty message', () => {
    const p = product({
      options: [
        {
          id: 'fill',
          kind: 'choice',
          label: 'Filling',
          choices: [
            { id: 'plain', label: 'Plain' },
            { id: 'jam', label: 'Jam', price: 150 },
          ],
        },
        { id: 'msg', kind: 'text', label: 'Message', max: 10, price: 300 },
      ],
    });
    expect(priceLine(p, line({ options: { fill: 'jam', msg: 'Hi' } })).line.unit).toBe(2450);
    expect(priceLine(p, line({ options: { msg: '   ' } })).line.unit).toBe(2000);
    expect(priceLine(p, line({ options: { msg: 'far too long for it' } })).problems).toHaveLength(1);
    expect(priceLine(p, line({ options: { fill: 'gold' } })).problems).toHaveLength(1);
  });
  it('rejects removed products, sizes and sold-out items', () => {
    expect(priceLine(undefined, line()).problems).toHaveLength(1);
    expect(priceLine(product({ availability: 'hidden' }), line()).problems).toHaveLength(1);
    expect(priceLine(product(), line({ variant: 'x' })).problems).toHaveLength(1);
    expect(priceLine(product({ availability: 'soldout' }), line()).problems).toHaveLength(1);
  });
  it('needs a full box, with real pieces only', () => {
    const p = product({
        variants: [{ id: 'nine', name: '9', price: 1800, pieces: 9 }],
        options: [
          {
            id: 'box',
            kind: 'assortment',
            label: 'Inside',
            pieces: [
              { id: 'a', label: 'A', image: '', allergens: [] },
              { id: 'b', label: 'B', image: '', allergens: [] },
            ],
          },
        ],
      }),
      test = (box: Record<string, number>) => priceLine(p, line({ variant: 'nine', options: { box } }));
    expect(test({ a: 4, b: 5 })).toMatchObject({ problems: [], line: { options: [{ value: '4 × A, 5 × B' }] } });
    for (const bad of [{ a: 8 }, { a: 10 }, { a: 4, c: 5 }, {}] as Record<string, number>[])
      expect(test(bad).problems).toHaveLength(1);
  });
  it('counts stock across lines of the same product', () => {
    const p = product({ stock: 3 }),
      find = () => p;
    expect(priceLine(p, line({ qty: 4 })).problems).toHaveLength(1);
    expect(stockProblems([line({ qty: 2 }), line({ qty: 2, variant: 'large' })], find)).toHaveLength(1);
    expect(stockProblems([line({ qty: 1 }), line({ qty: 2, variant: 'large' })], find)).toHaveLength(0);
  });
  it('taxes goods, packaging and delivery, rounded to the cent', () => {
    expect(totals(1999, 500, settings({ packagingFee: 100 }, { tax: { label: 'Tax', bps: 825 } }))).toEqual({
      subtotal: 1999,
      packaging: 100,
      delivery: 500,
      tax: 214,
      total: 2813,
    });
    expect(totals(0, 0, settings({ packagingFee: 100 })).total).toBe(0);
  });
  it('finds the most exact delivery zone', () => {
    const s = settings({
      zones: [
        { id: 'a', name: 'A', prefixes: ['10'], fee: 1, minimum: 0 },
        { id: 'b', name: 'B', prefixes: ['sw1 a'], fee: 2, minimum: 0 },
        { id: 'c', name: 'C', prefixes: ['101'], fee: 3, minimum: 0 },
      ],
    });
    expect(zoneFor('10155', s)?.id).toBe('c');
    expect(zoneFor('10999', s)?.id).toBe('a');
    expect(zoneFor('SW1A 2AA', s)?.id).toBe('b');
    expect(zoneFor('99', s)).toBeNull();
    expect(zoneFor('', s)).toBeNull();
  });
});

describe('schedule', () => {
  const now = new Date('2027-03-01T09:40:00Z'),
    none = { leadDays: 0, bakeDays: [] }; // a Monday
  it('needs the notice time today and offers full days after', () => {
    const d = openDays(settings(), none, new Map(), now);
    expect(d[0]).toMatchObject({ date: '2027-03-01' });
    expect(d[0]!.slots.map((s) => s.time)).toEqual(['11:00', '11:30']);
    expect(d[1]!.slots).toHaveLength(6);
  });
  it('counts made-to-order days, and one more after the cut-off', () => {
    expect(openDays(settings(), { ...none, leadDays: 2 }, new Map(), now)[0]!.date).toBe('2027-03-03');
    expect(openDays(settings({ cutoff: '09:30' }), { ...none, leadDays: 2 }, new Map(), now)[0]!.date).toBe(
      '2027-03-04',
    );
  });
  it('skips closed days, closures and full slots', () => {
    const hours = [...settings().hours];
    hours[2] = null;
    const d = openDays(
      settings({}, { hours, closures: ['2027-03-03'] }),
      none,
      new Map([['2027-03-04 09:00', 2]]),
      now,
    );
    expect(d.map((x) => x.date).slice(0, 2)).toEqual(['2027-03-01', '2027-03-04']);
    expect(d[1]!.slots[0]!.time).toBe('09:30');
  });
  it('offers only days that suit every bake-day item', () => {
    const on = (...b: number[][]) =>
      openDays(settings(), { leadDays: 0, bakeDays: b }, new Map(), now).map((d) => d.date);
    expect(on([3, 5], [5])).toEqual(['2027-03-05']);
    expect(on([1], [2])).toEqual([]);
  });
  it('uses the shop clock, not the server clock', () => {
    expect(shopNow('Asia/Tokyo', new Date('2027-03-01T20:00:00Z'))).toEqual({ date: '2027-03-02', minute: 300 });
    expect(openNow(settings({}, { timezone: 'Asia/Tokyo' }), new Date('2027-03-01T00:30:00Z'))).toBe(true);
    expect(openNow(settings(), new Date('2027-03-01T12:00:00Z'))).toBe(false);
  });
});

describe('settings', () => {
  it('starts closed, in preview, and valid', () => {
    expect(settingsSchema.parse(startingSettings)).toEqual(startingSettings);
    expect(startingSettings.ordering.open).toBe(false);
    expect(startingSettings.sample).toBe(true);
  });
  it('refuses nonsense', () => {
    const bad = (x: object) => settingsSchema.safeParse({ ...startingSettings, ...x }).success;
    expect(bad({ timezone: 'Mars/Base' })).toBe(false);
    expect(bad({ hours: [{ open: '18:00', close: '09:00' }, null, null, null, null, null, null] })).toBe(false);
    expect(bad({ store: { ...startingSettings.store, social: [{ label: 'x', url: 'javascript:alert(1)' }] } })).toBe(
      false,
    );
  });
});
