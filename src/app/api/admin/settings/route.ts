import { database } from '@/server/db';
import { refreshShop } from '@/server/catalog';
import { json, route } from '@/server/http';
import { settings } from '@/server/schema';
import { settingsSchema } from '@/server/settings';
export const PUT = route({ role: 'owner' }, async (req) => {
  const s = settingsSchema.parse(await req.json()),
    db = await database();
  await db.transaction(async (tx) => {
    for (const [key, value] of Object.entries(s))
      await tx
        .insert(settings)
        .values({ key, value })
        .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
  });
  refreshShop();
  return json({ ok: true });
});
