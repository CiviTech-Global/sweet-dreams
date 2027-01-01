import 'server-only';
import { ZodError } from 'zod';
import { env } from './env';
import { log } from './log';
import { staffFrom, type Staff } from './auth';

export class Refusal extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: Record<string, unknown>,
  ) {
    super(message);
  }
}
export const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

const hits = new Map<string, { n: number; until: number }>();
/** Counts requests per visitor per minute, in this process. Behind a proxy set TRUST_PROXY=true, otherwise visitors share one larger allowance. */
function limit(req: Request, name: string, perMinute: number) {
  const ip = env.TRUST_PROXY ? req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() : undefined,
    key = `${name}:${ip ?? 'all'}`,
    now = Date.now(),
    cap = ip ? perMinute : perMinute * 10;
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.until < now) {
    hits.set(key, { n: 1, until: now + 60_000 });
    return;
  }
  if (++h.n > cap) throw new Refusal(429, 'Too many tries just now. Please wait a minute and try again.');
}

interface Rules {
  limit?: number;
  role?: 'staff' | 'owner';
  maxBytes?: number;
}
type Context<P> = { params: Promise<P> };
/** Wraps an API route: same-origin check, size and rate limits, sign-in and role, then tidy errors. */
export function route<P = Record<string, never>>(
  rules: Rules,
  handler: (req: Request, ctx: { params: P; staff: Staff }) => Promise<Response>,
) {
  return async (req: Request, ctx: Context<P>) => {
    const path = new URL(req.url).pathname;
    try {
      if (req.method !== 'GET') {
        const origin = req.headers.get('origin');
        if (origin && origin !== new URL(env.SITE_URL).origin && new URL(origin).host !== req.headers.get('host'))
          throw new Refusal(403, 'This request came from another site.');
        if (!origin && req.headers.get('sec-fetch-site') === 'cross-site')
          throw new Refusal(403, 'This request came from another site.');
        if (req.body && !req.headers.has('content-length'))
          throw new Refusal(411, 'That request did not say how large it is.');
        if (Number(req.headers.get('content-length') ?? 0) > (rules.maxBytes ?? 100_000))
          throw new Refusal(413, 'That is too large to send.');
      }
      if (rules.limit) limit(req, `${req.method} ${path.replace(/[0-9a-f-]{20,}/g, ':id')}`, rules.limit);
      const staff = rules.role ? await staffFrom(req) : null;
      if (rules.role && !staff) throw new Refusal(401, 'Please sign in again.');
      if (rules.role === 'owner' && staff?.role !== 'owner') throw new Refusal(403, 'Only an owner can change this.');
      return await handler(req, { params: await ctx.params, staff: staff as Staff });
    } catch (e) {
      if (e instanceof Refusal) return json({ error: e.message, ...e.data }, e.status);
      if (e instanceof ZodError)
        return json(
          {
            error: 'Please check the highlighted details.',
            fields: Object.fromEntries(e.issues.map((i) => [i.path.join('.'), i.message])),
          },
          422,
        );
      if (e instanceof SyntaxError) return json({ error: 'That request could not be read.' }, 400);
      log.error('request_failed', e, { path, method: req.method });
      return json({ error: 'Something went wrong on our side. Nothing was saved. Please try again.' }, 500);
    }
  };
}
