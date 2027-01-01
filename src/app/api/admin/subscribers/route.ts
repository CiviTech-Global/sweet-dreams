import { asc } from 'drizzle-orm';
import { database } from '@/server/db';
import { route } from '@/server/http';
import { subscribers } from '@/server/schema';
export const GET = route({ role: 'owner' }, async () => {
  const r = await (await database()).select().from(subscribers).orderBy(asc(subscribers.createdAt)),
    safe = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;
  return new Response(['email,joined', ...r.map((s) => `${safe(s.email)},${s.createdAt.toISOString()}`)].join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="subscribers.csv"',
      'Cache-Control': 'no-store',
    },
  });
});
