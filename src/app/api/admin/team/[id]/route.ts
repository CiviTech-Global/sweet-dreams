import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { database } from '@/server/db';
import { json, Refusal, route } from '@/server/http';
import { newPassword } from '@/server/input';
import { hashPassword } from '@/server/password';
import { sessions, users } from '@/server/schema';
type P = { id: string };
const id = (p: P) => z.uuid().parse(p.id);
/** Sets a new password and signs that person out everywhere. */
export const PATCH = route<P>({ role: 'owner', limit: 20 }, async (req, { params }) => {
  const { password } = z.object({ password: newPassword }).parse(await req.json()),
    key = id(params),
    hash = await hashPassword(password);
  await (
    await database()
  ).transaction(async (tx) => {
    const r = await tx.update(users).set({ password: hash }).where(eq(users.id, key)).returning({ id: users.id });
    if (!r.length) throw new Refusal(404, 'That person is no longer on the team.');
    await tx.delete(sessions).where(eq(sessions.userId, key));
  });
  return json({ ok: true });
});
/** Nobody can remove themselves, so there is always an owner left. */
export const DELETE = route<P>({ role: 'owner' }, async (_req, { params, staff }) => {
  const key = id(params);
  if (key === staff.id) throw new Refusal(409, 'You cannot remove your own account.');
  await (await database()).delete(users).where(eq(users.id, key));
  return json({ ok: true });
});
