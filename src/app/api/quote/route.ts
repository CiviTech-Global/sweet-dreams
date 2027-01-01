import { json, route } from '@/server/http';
import { quoteSchema } from '@/server/input';
import { quote } from '@/server/orders';
export const POST = route({ limit: 90 }, async (req) => json(await quote(quoteSchema.parse(await req.json()))));
