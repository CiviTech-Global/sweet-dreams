import { database } from '@/server/db';
import { json, Refusal, route } from '@/server/http';
import { memberSchema } from '@/server/input';
import { hashPassword } from '@/server/password';
import { users } from '@/server/schema';
export const POST = route({ role: 'owner', limit: 20 }, async (req) => {
  const { password, ...who } = memberSchema.parse(await req.json()),
    [u] = await (
      await database()
    )
      .insert(users)
      .values({ ...who, password: await hashPassword(password) })
      .onConflictDoNothing()
      .returning({ id: users.id });
  if (!u) throw new Refusal(409, 'Someone on the team already uses that email.');
  return json(u, 201);
});
