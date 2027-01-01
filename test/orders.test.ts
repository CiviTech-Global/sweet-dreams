import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import Stripe from 'stripe';
import { eq } from 'drizzle-orm';
import { beforeEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { CartLine, Settings } from '@/lib/types';
import type { OrderInput } from '@/server/input';

// Stripe itself is never contacted here. Opening its page is replaced; checking its signatures is the real code.
const pay = vi.hoisted(() => ({ start: vi.fn(async (_o: unknown, _i: unknown) => 'https://pay.example/session') }));
vi.hoisted(() => {
  process.env.STRIPE_SECRET_KEY = 'sk_test_local';
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_local';
});
vi.mock('@/server/payments', async (real) => ({
  ...(await real<typeof import('@/server/payments')>()),
  startPayment: pay.start,
}));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => undefined, set() {}, delete() {} }),
  headers: async () => new Headers(),
}));

const { database } = await import('@/server/db'),
  { refreshShop, shop } = await import('@/server/catalog'),
  { orders, orderItems, products, settings, users } = await import('@/server/schema');
const { advance, orderByToken, placeOrder, quote } = await import('@/server/orders'),
  { startingSettings } = await import('@/server/settings'),
  { POST: webhook } = await import('@/app/api/stripe/webhook/route');
const { startProducts, startCategories, startCollections, allergensIn } = await import('@/content/catalog'),
  { productSchema, collectionSchema } = await import('@/server/input');

const configure = async (o: Partial<Settings['ordering']> = {}, rest: Partial<Settings> = {}) => {
  const db = await database(),
    all = {
      ...startingSettings,
      hours: Array(7).fill({ open: '08:00', close: '20:00' }),
      ...rest,
      ordering: { ...startingSettings.ordering, open: true, leadMinutes: 0, ...o },
    };
  await db.delete(settings);
  await db.insert(settings).values(Object.entries(all).map(([key, value]) => ({ key, value })));
  refreshShop();
};
const line = (slug: string, variant: string, qty = 1, options: CartLine['options'] = {}): CartLine => ({
  slug,
  variant,
  qty,
  options,
});
const truffles = line('cocoa-truffles', 'box-of-9');
const draft = async (lines: CartLine[] = [truffles], x: Partial<OrderInput> = {}): Promise<OrderInput> => {
  const method = x.method ?? 'pickup',
    q = await quote({ lines, method, postcode: x.postcode ?? '' }),
    d = q.days[1]!;
  return {
    requestId: randomUUID(),
    lines,
    method,
    payment: 'counter',
    expected: q.total,
    date: d.date,
    time: d.slots[3]!.time,
    name: 'Test Person',
    email: 'test@example.com',
    phone: '+1 555 0100',
    address: '',
    postcode: '',
    notes: '',
    ...x,
  };
};
const setStock = async (slug: string, stock: number | null) => {
  await (await database()).update(products).set({ stock }).where(eq(products.slug, slug));
  refreshShop();
};
const stock = async (slug: string) =>
  (await (await database()).select({ n: products.stock }).from(products).where(eq(products.slug, slug)))[0]!.n;
const stored = async () => (await (await database()).select().from(orders)).length;
const refused = (p: Promise<unknown>) =>
  p.then(
    () => {
      throw new Error('was accepted');
    },
    (e: { status?: number; message: string }) => ({ status: e.status, message: e.message }),
  );
const say = (type: string, id: string, extra = {}, secret = 'whsec_local') => {
  const body = JSON.stringify({
    id: 'evt_1',
    object: 'event',
    type,
    data: { object: { id: 'cs_1', payment_status: 'paid', metadata: { order: id }, ...extra } },
  });
  return webhook(
    new Request('http://localhost:3000/api/stripe/webhook', {
      method: 'POST',
      body,
      headers: { 'stripe-signature': Stripe.webhooks.generateTestHeaderString({ payload: body, secret }) },
    }),
  );
};

beforeAll(async () => {
  await database();
});
beforeEach(async () => {
  const db = await database();
  await db.delete(orders);
  await setStock('cocoa-truffles', null);
  await configure();
  pay.start.mockReset();
  pay.start.mockResolvedValue('https://pay.example/session');
});

describe('starting menu', () => {
  it('covers every category, with valid, unique products', () => {
    expect(new Set(startProducts.map((p) => p.slug)).size).toBe(startProducts.length);
    for (const c of startCategories)
      expect(
        startProducts.some((p) => p.category === c.slug && p.dept === c.dept),
        c.slug,
      ).toBe(true);
    for (const p of startProducts) {
      const r = productSchema.safeParse(p);
      expect(r.success ? '' : `${p.slug}: ${r.error.message}`).toBe('');
    }
    for (const c of startCollections) {
      expect(collectionSchema.safeParse(c).success).toBe(true);
      for (const s of c.products)
        expect(
          startProducts.some((p) => p.slug === s),
          s,
        ).toBe(true);
    }
  });
  it('has a picture with alt text and credit for everything, and the files exist', async () => {
    const { existsSync } = await import('node:fs');
    const credits = (await import('@/content/photos.json')).default as Record<
      string,
      { license: string; author: string; page: string }
    >;
    for (const ph of startProducts.flatMap((p) => p.photos)) {
      expect(ph.alt, ph.src).not.toBe('');
      expect(existsSync(`public${ph.src}`), ph.src).toBe(true);
    }
    for (const [k, c] of Object.entries(credits)) {
      expect(existsSync(`public/photos/${k}.jpg`)).toBe(true);
      expect(c.license && c.author && c.page, k).toBeTruthy();
    }
  });
  it('makes no dietary claims and reads allergens correctly', () => {
    expect(startProducts.every((p) => p.dietary.length === 0)).toBe(true);
    expect(allergensIn('Wheat flour, butter, egg yolks, soya lecithin')).toEqual(['Gluten', 'Milk', 'Eggs', 'Soya']);
    expect(allergensIn('Coconut milk, cocoa butter, sugar')).toEqual([]);
    expect(allergensIn('Peanut butter')).toEqual(['Peanuts']);
    expect(allergensIn('Almonds, hazelnut paste, raisins (with sulphites)')).toEqual(['Nuts', 'Sulphites']);
  });
  it('fills the database once and creates the owner with a hashed password', async () => {
    const db = await database(),
      s = await shop(),
      [u] = await db.select().from(users);
    expect(s.products).toHaveLength(startProducts.length);
    expect(u!.role).toBe('owner');
    expect(u!.password).not.toContain('test only');
  });
});

describe('placing an order', () => {
  it('stores what the server priced, not what the browser says', async () => {
    const d = await draft([line('cocoa-truffles', 'box-of-9', 2)]),
      { token, payUrl } = await placeOrder(d),
      r = (await orderByToken(token))!;
    expect(payUrl).toBeNull();
    expect(r.order).toMatchObject({ status: 'placed', subtotal: 3800, tax: 304, total: 4104, paidAt: null });
    expect(r.items[0]).toMatchObject({ name: 'Cocoa-dusted truffles', qty: 2, unit: 1900 });
    expect((await refused(placeOrder({ ...d, requestId: randomUUID(), expected: 1 }))).status).toBe(409);
    expect(await stored()).toBe(1);
  });
  it('refuses while ordering is switched off', async () => {
    const d = await draft();
    await configure({ open: false });
    expect((await refused(placeOrder(d))).status).toBe(503);
    expect(await stored()).toBe(0);
  });
  it('gives one order for a repeated or simultaneous request', async () => {
    const d = await draft(),
      all = await Promise.all([placeOrder(d), placeOrder(d), placeOrder(d)]);
    await placeOrder(d);
    expect(new Set(all.map((x) => x.token)).size).toBe(1);
    expect(await stored()).toBe(1);
  });
  it('never sells more than the stock', async () => {
    await setStock('cocoa-truffles', 2);
    const ds = [await draft(), await draft(), await draft()],
      r = await Promise.allSettled(ds.map((d) => placeOrder(d)));
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(2);
    expect(await stock('cocoa-truffles')).toBe(0);
    expect(await stored()).toBe(2);
  });
  it('never overfills a time slot', async () => {
    await configure({ slotCapacity: 2 });
    const d = await draft(),
      r = await Promise.allSettled([1, 2, 3, 4].map(() => placeOrder({ ...d, requestId: randomUUID() })));
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(2);
    expect(
      (await quote({ lines: [truffles], method: 'pickup', postcode: '' })).days
        .find((x) => x.date === d.date)!
        .slots.some((s) => s.time === d.time),
    ).toBe(false);
  });
  it('refuses times that were never offered', async () => {
    const d = await draft();
    for (const x of [{ time: '03:00' }, { date: '2020-01-01' }, { time: '08:07' }])
      expect((await refused(placeOrder({ ...d, ...x }))).status).toBe(409);
  });
  it('applies delivery zones, minimums and collection-only items', async () => {
    const q = (lines: CartLine[], postcode: string) => quote({ lines, method: 'delivery', postcode });
    expect((await q([line('cocoa-truffles', 'box-of-9', 3)], '10012')).delivery).toBe(500);
    expect((await q([truffles], '10012')).problems[0]!.message).toContain('starts at $20.00');
    expect((await q([truffles], '90210')).problems[0]!.message).toContain('do not deliver');
    expect((await q([line('vanilla-bean', 'tub-500-ml', 3)], '10012')).problems[0]!.message).toContain(
      'only be collected',
    );
  });
  it('keeps the real contents of a filled box', async () => {
    const box = (b: Record<string, number>) => [
        line('chocolate-box', '4-pieces', 1, { box: b, ribbon: 'plum', card: 'With love' }),
      ],
      { token } = await placeOrder(await draft(box({ salted: 3, mint: 1 })));
    expect((await orderByToken(token))!.items[0]!.options.map((o) => o.value)).toEqual([
      '3 × Salted caramel, 1 × Fresh mint',
      'Plum',
      'With love',
    ]);
    expect((await quote({ lines: box({ salted: 3 }), method: 'pickup', postcode: '' })).problems).toHaveLength(1);
  });
});

describe('card payments', () => {
  const card = async () => {
    const r = await placeOrder(await draft(undefined, { payment: 'card' })),
      o = (await orderByToken(r.token))!.order;
    return { ...r, id: o.id, now: async () => (await orderByToken(r.token))!.order };
  };
  it('waits for a signed event before calling an order paid', async () => {
    const o = await card();
    expect(o.payUrl).toBe('https://pay.example/session');
    expect(await o.now()).toMatchObject({ status: 'awaiting_payment', paidAt: null });
    expect((await say('checkout.session.completed', o.id, {}, 'whsec_wrong')).status).toBe(400);
    expect((await o.now()).paidAt).toBeNull();
    expect((await say('checkout.session.completed', o.id, { payment_status: 'unpaid' })).status).toBe(200);
    expect((await o.now()).status).toBe('awaiting_payment');
    await say('checkout.session.completed', o.id);
    await say('checkout.session.completed', o.id);
    expect(await o.now()).toMatchObject({ status: 'placed', stripeSession: 'cs_1' });
  });
  it('gives the stock back once when payment expires, and never cancels a paid order', async () => {
    await setStock('cocoa-truffles', 5);
    const a = await card();
    expect(await stock('cocoa-truffles')).toBe(4);
    await say('checkout.session.expired', a.id);
    await say('checkout.session.expired', a.id);
    expect((await a.now()).status).toBe('cancelled');
    expect(await stock('cocoa-truffles')).toBe(5);
    const b = await card();
    await say('checkout.session.completed', b.id);
    await say('checkout.session.expired', b.id);
    expect((await b.now()).status).toBe('placed');
  });
  it('orders nothing when the payment page cannot be opened', async () => {
    await setStock('cocoa-truffles', 5);
    pay.start.mockRejectedValue(new Error('offline'));
    const d = await draft(undefined, { payment: 'card' });
    expect((await refused(placeOrder(d))).status).toBe(502);
    expect(await stock('cocoa-truffles')).toBe(5);
    expect((await (await database()).select().from(orders))[0]!.status).toBe('cancelled');
  });
  it('records a payment that arrives after cancelling, for a refund', async () => {
    const o = await card();
    await say('checkout.session.expired', o.id);
    await say('checkout.session.completed', o.id);
    const n = await o.now();
    expect(n.status).toBe('cancelled');
    expect(n.paidAt).not.toBeNull();
  });
});

describe('after the order', () => {
  it('moves one step at a time and returns stock when cancelled', async () => {
    await setStock('cocoa-truffles', 3);
    const { token } = await placeOrder(await draft()),
      { order } = (await orderByToken(token))!;
    expect((await refused(advance(order.id, 'completed', 'A'))).status).toBe(409);
    await advance(order.id, 'confirmed', 'A');
    await advance(order.id, 'ready', 'A');
    await advance(order.id, 'cancelled', 'A');
    expect(await stock('cocoa-truffles')).toBe(3);
    expect((await refused(advance(order.id, 'ready', 'A'))).status).toBe(409);
  });
  it('keeps the order readable after a product is deleted, and hides it from guesses', async () => {
    const db = await database(),
      [p] = await db
        .insert(products)
        .values({ ...startProducts[0]!, slug: 'short-lived' })
        .returning();
    refreshShop();
    const { token } = await placeOrder(await draft([line('short-lived', 'whole-loaf')]));
    await db.delete(products).where(eq(products.id, p!.id));
    refreshShop();
    expect((await orderByToken(token))!.items[0]).toMatchObject({ name: 'Country sourdough', productId: null });
    expect(await orderByToken('a'.repeat(32))).toBeNull();
    expect(await orderByToken("' or 1=1")).toBeNull();
    expect(await db.select().from(orderItems)).toHaveLength(1);
  });
});

describe('uploads', () => {
  const save = async (body: BlobPart) =>
    (await import('@/server/uploads')).savePicture(
      new File([body], '../../x.jpg', { type: 'image/jpeg' }),
      'inquiries',
      300,
    );
  it('re-encodes pictures, drops hidden data and uses its own file name', async () => {
    const src = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#c8323e' } })
        .withExif({ IFD0: { Copyright: 'secret place' } })
        .jpeg()
        .toBuffer(),
      name = await save(new Uint8Array(src)),
      out = (await (await import('@/server/uploads')).readPicture('inquiries', name))!,
      m = await sharp(out).metadata();
    expect(name).toMatch(/^[0-9a-f-]{36}\.jpg$/);
    expect([m.width, m.height, m.exif]).toEqual([300, 200, undefined]);
  });
  it('refuses anything that is not a picture', async () => {
    for (const bad of ['<script>alert(1)</script>', '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'])
      expect((await refused(save(bad))).status).toBe(422);
    expect(await (await import('@/server/uploads')).readPicture('inquiries', '../../package.json')).toBeNull();
  });
});
