import { database } from '@/server/db';
import { refreshShop } from '@/server/catalog';
import { json, Refusal, route } from '@/server/http';
import { productSchema } from '@/server/input';
import { products } from '@/server/schema';
export const POST = route({ role: 'owner' }, async (req) => {
  const [p] = await (
    await database()
  )
    .insert(products)
    .values(productSchema.parse(await req.json()))
    .onConflictDoNothing()
    .returning({ id: products.id });
  if (!p) throw new Refusal(409, 'Another product already uses that web address.');
  refreshShop();
  return json(p, 201);
});
