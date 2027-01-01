import { database } from '@/server/db';
import { json, route } from '@/server/http';
import { newsletterSchema } from '@/server/input';
import { subscribers } from '@/server/schema';
export const POST = route({ limit: 6 }, async (req) => {
  const { email } = newsletterSchema.parse(await req.json());
  await (await database()).insert(subscribers).values({ email }).onConflictDoNothing();
  return json({ ok: true }, 201);
});
