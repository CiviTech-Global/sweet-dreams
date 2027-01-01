import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { database } from '@/server/db';
import { json, route } from '@/server/http';
import { messages } from '@/server/schema';
export const PATCH = route<{ id: string }>({ role: 'staff' }, async (req, { params }) => {
  const { handled } = z.object({ handled: z.boolean() }).parse(await req.json());
  await (
    await database()
  )
    .update(messages)
    .set({ handled })
    .where(eq(messages.id, z.uuid().parse(params.id)));
  return json({ ok: true });
});
