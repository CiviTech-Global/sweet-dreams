import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { database } from '@/server/db';
import { json, route } from '@/server/http';
import { inquiries } from '@/server/schema';
export const PATCH = route<{ id: string }>({ role: 'staff' }, async (req, { params }) => {
  const b = z
    .object({ status: z.enum(['new', 'quoted', 'agreed', 'closed']), staffNote: z.string().max(2000) })
    .partial()
    .parse(await req.json());
  await (
    await database()
  )
    .update(inquiries)
    .set(b)
    .where(eq(inquiries.id, z.uuid().parse(params.id)));
  return json({ ok: true });
});
