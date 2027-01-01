import { searchList, shop } from '@/server/catalog';
import { json, route } from '@/server/http';
/** The public catalogue, used by the search panel. */
export const GET = route({ limit: 120 }, async () =>
  json(searchList((await shop()).products), 200, { 'Cache-Control': 'public, max-age=60' }),
);
