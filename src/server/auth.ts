import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, lt } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { database } from './db';
import { env } from './env';
import { hashPassword, samePassword } from './password';
import { sessions, users } from './schema';

export interface Staff {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'staff';
}
const COOKIE = 'sweet_staff',
  HOURS = 12;
const digest = (t: string) => createHash('sha256').update(t).digest('hex');
let decoy: Promise<string> | undefined;

export async function signIn(email: string, password: string): Promise<Staff | null> {
  const db = await database(),
    [u] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
  // An unknown address takes as long as a wrong password, so neither can be told apart.
  const ok = await samePassword(password, u?.password ?? (await (decoy ??= hashPassword('no such person'))));
  if (!u || !ok) return null;
  const token = randomBytes(32).toString('base64url'),
    expiresAt = new Date(Date.now() + HOURS * 3_600_000);
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({ hash: digest(token), userId: u.id, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: env.SITE_URL.startsWith('https'),
    path: '/',
    expires: expiresAt,
  });
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}
async function find(token: string | undefined): Promise<Staff | null> {
  if (!token) return null;
  const db = await database(),
    [r] = await db
      .select({ id: users.id, email: users.email, name: users.name, role: users.role })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.hash, digest(token)), gt(sessions.expiresAt, new Date())));
  return r ?? null;
}
export const currentStaff = async () => find((await cookies()).get(COOKIE)?.value);
export const staffFrom = (_req: Request) => currentStaff();
export async function signOut() {
  const jar = await cookies(),
    t = jar.get(COOKIE)?.value;
  if (t) await (await database()).delete(sessions).where(eq(sessions.hash, digest(t)));
  jar.delete(COOKIE);
}
