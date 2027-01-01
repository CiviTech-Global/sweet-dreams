import { Refusal, route } from '@/server/http';
import { readPicture } from '@/server/uploads';
/** Customers' reference pictures are private: only signed-in staff can open them. */
export const GET = route<{ name: string }>({ role: 'staff' }, async (_req, { params }) => {
  const b = await readPicture('inquiries', params.name);
  if (!b) throw new Refusal(404, 'Picture not found.');
  return new Response(new Uint8Array(b), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store' },
  });
});
