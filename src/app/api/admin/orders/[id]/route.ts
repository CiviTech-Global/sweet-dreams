import { z } from 'zod';
import { json, route } from '@/server/http';
import { advance } from '@/server/orders';
export const PATCH = route<{ id: string }>({ role: 'staff' }, async (req, { params, staff }) => {
  const { status } = z
    .object({ status: z.enum(['confirmed', 'ready', 'completed', 'cancelled']) })
    .parse(await req.json());
  await advance(z.uuid().parse(params.id), status, staff.name);
  return json({ ok: true });
});
