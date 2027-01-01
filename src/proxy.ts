import { NextResponse, type NextRequest } from 'next/server';
/** Security headers for every page. Scripts need this request's nonce, so injected ones never run. */
export function proxy(req: NextRequest) {
  const nonce = btoa(crypto.randomUUID()),
    dev = process.env.NODE_ENV === 'development',
    secure = process.env.SITE_URL?.startsWith('https');
  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob:`,
    `font-src 'self'`,
    `connect-src 'self'${dev ? ' ws:' : ''}`,
    `frame-src https://www.openstreetmap.org`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    ...(secure ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
  const headers = new Headers(req.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', csp);
  const res = NextResponse.next({ request: { headers } });
  for (const [k, v] of Object.entries({
    'Content-Security-Policy': csp,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'X-Frame-Options': 'DENY',
    ...(secure ? { 'Strict-Transport-Security': 'max-age=63072000; includeSubDomains' } : {}),
  }))
    res.headers.set(k, v);
  return res;
}
export const config = {
  matcher: [{ source: '/((?!_next/static|_next/image|photos/|renders/|bonbons/|brand/|icon.svg).*)' }],
};
