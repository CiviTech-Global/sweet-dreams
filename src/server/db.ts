import 'server-only';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { env } from './env';
import * as schema from './schema';
import { seed } from './seed';

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const migrationsFolder = join(process.cwd(), 'migrations');

/** PostgreSQL when DATABASE_URL is a postgres:// address. Otherwise an embedded Postgres (PGlite) for development and tests. */
async function open(): Promise<Db> {
  const url = env.DATABASE_URL;
  if (url?.startsWith('postgres')) {
    const [{ drizzle }, { migrate }, pg] = await Promise.all([
      import('drizzle-orm/node-postgres'),
      import('drizzle-orm/node-postgres/migrator'),
      import('pg'),
    ]);
    const pool = new pg.default.Pool({ connectionString: url, max: 10 }),
      client = await pool.connect();
    try {
      await client.query('select pg_advisory_lock(7331)');
      await migrate(drizzle(client, { schema }), { migrationsFolder });
      await seed(drizzle(client, { schema }) as unknown as Db);
    } finally {
      await client.query('select pg_advisory_unlock(7331)');
      client.release();
    }
    return drizzle(pool, { schema }) as unknown as Db;
  }
  if (env.NODE_ENV === 'production' && !env.ALLOW_EMBEDDED_DB)
    throw new Error(
      'Set DATABASE_URL to a PostgreSQL address. (ALLOW_EMBEDDED_DB=true permits the single-process embedded database.)',
    );
  const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
    import('@electric-sql/pglite'),
    import('drizzle-orm/pglite'),
    import('drizzle-orm/pglite/migrator'),
  ]);
  const dir = join(env.DATA_DIR, 'pg');
  if (url !== 'memory') mkdirSync(dir, { recursive: true });
  const db = drizzle(url === 'memory' ? new PGlite() : new PGlite(dir), { schema });
  await migrate(db, { migrationsFolder });
  await seed(db as unknown as Db);
  return db as unknown as Db;
}

const store = globalThis as unknown as { sweetDb?: Promise<Db> };
export const database = () =>
  (store.sweetDb ??= open().catch((e) => {
    store.sweetDb = undefined;
    throw e;
  }));
