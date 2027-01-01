import { z } from 'zod';
import { refreshShop } from '@/server/catalog';
import { database } from '@/server/db';
import { json, route } from '@/server/http';
import { categorySchema, collectionSchema } from '@/server/input';
import { categories, collections } from '@/server/schema';
/** Saves one collection or one category, creating it if it is new. */
export const PUT = route({ role: 'owner' }, async (req) => {
  const b = z
      .union([z.object({ collection: collectionSchema }), z.object({ category: categorySchema })])
      .parse(await req.json()),
    db = await database();
  if ('collection' in b)
    await db
      .insert(collections)
      .values(b.collection)
      .onConflictDoUpdate({ target: collections.slug, set: b.collection });
  else await db.insert(categories).values(b.category).onConflictDoUpdate({ target: categories.slug, set: b.category });
  refreshShop();
  return json({ ok: true });
});
