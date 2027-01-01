import { sql } from 'drizzle-orm';
import { database } from '@/server/db';
import { json, route } from '@/server/http';
export const GET = route({}, async () => {
  await (await database()).execute(sql`select 1`);
  return json({ ok: true });
});
