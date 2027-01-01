import { json, Refusal, route } from '@/server/http';
import { savePicture } from '@/server/uploads';
export const POST = route({ role: 'owner', maxBytes: 9_000_000 }, async (req) => {
  const f = (await req.formData()).get('file');
  if (!(f instanceof File)) throw new Refusal(422, 'Choose a picture.');
  return json({ src: `/media/${await savePicture(f, 'media', 1800)}` }, 201);
});
