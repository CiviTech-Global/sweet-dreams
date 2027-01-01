import { json, route } from '@/server/http';
import { orderSchema } from '@/server/input';
import { placeOrder } from '@/server/orders';
export const POST = route({ limit: 10 }, async (req) =>
  json(await placeOrder(orderSchema.parse(await req.json())), 201),
);
