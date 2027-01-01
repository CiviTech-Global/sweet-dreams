import { and, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { refreshShop } from '@/server/catalog';
import { database } from '@/server/db';
import { json, Refusal, route } from '@/server/http';
import { productSchema, stockSchema } from '@/server/input';
import { products } from '@/server/schema';
type P = { id: string };
const id = (p: P) => z.uuid().parse(p.id);
/** Anyone on the team can mark something sold out. Only owners can change the rest. */
export const PATCH = route<P>({ role: 'staff' }, async (req, { params }) => {
  const r = await (
    await database()
  )
    .update(products)
    .set({ ...stockSchema.parse(await req.json()), updatedAt: new Date() })
    .where(eq(products.id, id(params)))
    .returning({ id: products.id });
  if (!r.length) throw new Refusal(404, 'Product not found.');
  refreshShop();
  return json({ ok: true });
});
export const PUT = route<P>({ role: 'owner' }, async (req, { params }) => {
  const db = await database(),
    data = productSchema.parse(await req.json()),
    key = id(params);
  if (
    (
      await db
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.slug, data.slug), ne(products.id, key)))
    ).length
  )
    throw new Refusal(409, 'Another product already uses that web address.');
  const r = await db
    .update(products)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(products.id, key))
    .returning({ id: products.id });
  if (!r.length) throw new Refusal(404, 'Product not found.');
  refreshShop();
  return json({ ok: true });
});
export const DELETE = route<P>({ role: 'owner' }, async (_req, { params }) => {
  await (await database()).delete(products).where(eq(products.id, id(params)));
  refreshShop();
  return json({ ok: true });
});
