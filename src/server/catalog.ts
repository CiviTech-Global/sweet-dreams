import 'server-only';
import { asc } from 'drizzle-orm';
import type { Category, Collection, Product, Settings } from '@/lib/types';
import { database } from './db';
import { categories, collections, products, settings } from './schema';
import { settingsSchema, startingSettings } from './settings';

export interface Shop {
  products: Product[];
  categories: Category[];
  collections: Collection[];
  settings: Settings;
}
const KEEP = 30_000,
  cache = globalThis as unknown as { sweetShop?: { at: number; shop: Promise<Shop> } };

async function load(): Promise<Shop> {
  const db = await database();
  const [p, c, k, s] = await Promise.all([
    db.select().from(products).orderBy(asc(products.sort), asc(products.name)),
    db.select().from(categories).orderBy(asc(categories.sort)),
    db.select().from(collections).orderBy(asc(collections.sort)),
    db.select().from(settings),
  ]);
  const saved = settingsSchema.safeParse({
    ...startingSettings,
    ...Object.fromEntries(s.map((r) => [r.key, r.value])),
  });
  return { products: p, categories: c, collections: k, settings: saved.success ? saved.data : startingSettings };
}

/** The catalogue and settings change rarely and are read on every page, so they are kept in memory for 30 seconds. */
export function shop(): Promise<Shop> {
  if (cache.sweetShop && Date.now() - cache.sweetShop.at < KEEP) return cache.sweetShop.shop;
  const loading = load();
  cache.sweetShop = { at: Date.now(), shop: loading };
  loading.catch(() => {
    cache.sweetShop = undefined;
  });
  return loading;
}
export const refreshShop = () => {
  cache.sweetShop = undefined;
};
export const onMenu = (p: Product) => p.availability !== 'hidden';
/** What the search panel needs, and no more. */
export const searchList = (products: Product[]) =>
  products.filter(onMenu).map((p) => ({
    slug: p.slug,
    name: p.name,
    short: p.short,
    dept: p.dept,
    photo: p.photos[0] ?? null,
    from: Math.min(...p.variants.map((v) => v.price)),
    words: `${p.ingredients} ${p.notes.join(' ')}`.toLowerCase(),
  }));
