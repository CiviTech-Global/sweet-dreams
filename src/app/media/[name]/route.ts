import { readPicture } from '@/server/uploads';
export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const b = await readPicture('media', (await ctx.params).name);
  return b
    ? new Response(new Uint8Array(b), {
        headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' },
      })
    : new Response('Not found', { status: 404 });
}
