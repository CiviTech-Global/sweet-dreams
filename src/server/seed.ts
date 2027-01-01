import 'server-only';
import { count } from 'drizzle-orm';
import { startCategories, startCollections, startProducts } from '@/content/catalog';
import type { Db } from './db';
import { env } from './env';
import { log } from './log';
import { hashPassword } from './password';
import { categories, collections, products, users } from './schema';

/** Runs at every start. Fills the menu only when it is completely empty, and creates an owner only when there is no staff account. */
export async function seed(db: Db) {
  const [c] = await db.select({ n: count() }).from(categories);
  if (!c?.n)
    await db.transaction(async (tx) => {
      await tx.insert(categories).values(startCategories);
      await tx.insert(products).values(startProducts);
      await tx.insert(collections).values(startCollections);
    });
  const [u] = await db.select({ n: count() }).from(users);
  if (u?.n) return;
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    log.warn('No staff account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD, then restart, to create the owner.');
    return;
  }
  await db
    .insert(users)
    .values({
      email: env.ADMIN_EMAIL.toLowerCase(),
      name: 'Owner',
      role: 'owner',
      password: await hashPassword(env.ADMIN_PASSWORD),
    })
    .onConflictDoNothing();
}
