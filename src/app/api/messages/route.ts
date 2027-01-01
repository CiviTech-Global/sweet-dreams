import { database } from '@/server/db';
import { json, route } from '@/server/http';
import { messageSchema } from '@/server/input';
import { toStaff } from '@/server/mail';
import { messages } from '@/server/schema';
export const POST = route({ limit: 6 }, async (req) => {
  const m = messageSchema.parse(await req.json());
  await (await database()).insert(messages).values(m);
  await toStaff(`Message: ${m.topic}`, `From ${m.name} (${m.email})\n\n${m.body}`);
  return json({ ok: true }, 201);
});
