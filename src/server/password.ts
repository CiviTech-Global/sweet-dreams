import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) =>
    scrypt(password.normalize(), salt, 64, { N: 32768, r: 8, p: 1, maxmem: 80_000_000 }, (e, k) => (e ? no(e) : ok(k))),
  );
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString('base64url')}.${(await derive(password, salt)).toString('base64url')}`;
}
export async function samePassword(password: string, stored: string) {
  const [salt = '', key = ''] = stored.split('.'),
    want = Buffer.from(key, 'base64url'),
    got = await derive(password, Buffer.from(salt, 'base64url'));
  return want.length === got.length && timingSafeEqual(want, got);
}
