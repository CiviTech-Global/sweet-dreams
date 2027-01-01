import 'server-only';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { env } from './env';
import { Refusal } from './http';

const MAX = 8_000_000;
/** Decodes and re-encodes every picture. Anything that is not really an image fails here, and hidden data such as location is dropped. */
export async function savePicture(file: File, folder: 'inquiries' | 'media', edge: number) {
  if (file.size > MAX) throw new Refusal(413, 'Each picture can be up to 8 MB.');
  let out: Buffer;
  try {
    const img = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000, failOn: 'error' }),
      m = await img.metadata();
    if (!['jpeg', 'png', 'webp', 'heif'].includes(m.format ?? '')) throw new Error('format');
    out = await img
      .rotate()
      .resize(edge, edge, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 84, mozjpeg: true })
      .toBuffer();
  } catch {
    throw new Refusal(422, 'One of the pictures could not be read. Please use a JPG, PNG or WebP.');
  }
  const dir = join(env.DATA_DIR, folder),
    name = `${randomUUID()}.jpg`;
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), out);
  return name;
}
export async function readPicture(folder: 'inquiries' | 'media', name: string) {
  if (!/^[0-9a-f-]{36}\.jpg$/.test(name)) return null;
  return readFile(join(env.DATA_DIR, folder, name)).catch(() => null);
}
