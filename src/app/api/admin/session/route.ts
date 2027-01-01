import { z } from 'zod';
import { signIn, signOut } from '@/server/auth';
import { json, Refusal, route } from '@/server/http';
import { log } from '@/server/log';
export const POST = route({ limit: 8 }, async (req) => {
  const b = z.object({ email: z.string().max(200), password: z.string().max(200) }).parse(await req.json()),
    u = await signIn(b.email, b.password);
  if (!u) {
    log.warn('sign_in_refused');
    throw new Refusal(401, 'That email and password do not match.');
  }
  return json({ role: u.role });
});
export const DELETE = route({}, async () => {
  await signOut();
  return json({ ok: true });
});
