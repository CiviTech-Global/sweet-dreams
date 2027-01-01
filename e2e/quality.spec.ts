import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { complaints, signIn } from './help';
const pages = [
  '/',
  '/bakery',
  '/candy',
  '/ice-cream',
  '/menu',
  '/collections/winter-table',
  '/gifts',
  '/custom-cakes',
  '/about',
  '/contact',
  '/products/macarons',
  '/products/vanilla-bean',
  '/legal/allergens',
  '/legal/privacy',
  '/credits',
  '/brand',
];
const check = async (page: import('@playwright/test').Page, p: string) => {
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  expect(
    r.violations.map(
      (v) =>
        `${p}: ${v.id} on ${v.nodes
          .slice(0, 4)
          .map((n) => `${n.target.join(' ')} [${n.any[0]?.message ?? ''}]`)
          .join(' | ')}`,
    ),
  ).toEqual([]);
};
for (const width of [1280, 390])
  for (const p of pages)
    test(`accessible and quiet at ${width}: ${p}`, async ({ page }) => {
      const bad = complaints(page);
      await page.setViewportSize({ width, height: 860 });
      await page.goto(p);
      await expect(page.locator('h1')).toHaveCount(1);
      await check(page, p);
      expect(bad).toEqual([]);
    });
test('basket, checkout, search and admin are accessible', async ({ page }) => {
  await page.goto('/products/shortbread');
  await page.getByRole('button', { name: /add to basket/i }).click();
  await page.getByRole('button', { name: 'In your basket' }).first().click();
  await expect(page.getByRole('dialog')).toContainText('Butter shortbread');
  await check(page, 'basket');
  await page.goto('/checkout');
  await expect(page.getByRole('button', { name: /place order|continue to payment/i })).toBeVisible();
  await check(page, 'checkout');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await check(page, 'search');
  await signIn(page.request);
  for (const p of [
    '/admin',
    '/admin/orders',
    '/admin/products',
    '/admin/products/new',
    '/admin/store',
    '/admin/collections',
    '/admin/team',
    '/admin/messages',
  ]) {
    await page.goto(p);
    await check(page, p);
  }
});
test('search engines: titles, descriptions, structured data and sitemap', async ({ page, request }) => {
  const seen = new Set<string>();
  for (const p of pages.filter((x) => x !== '/brand')) {
    await page.goto(p);
    const t = await page.title(),
      d = await page.locator('meta[name="description"]').getAttribute('content');
    expect(d!.length, p).toBeGreaterThan(30);
    expect(seen.has(t), `${p}: ${t}`).toBe(false);
    seen.add(t);
    expect(await page.locator('link[rel="canonical"]').getAttribute('href'), p).toContain(p === '/' ? 'localhost' : p);
    expect(await page.locator('meta[property="og:image"]').count(), p).toBeGreaterThan(0);
  }
  await page.goto('/products/macarons');
  const data = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((x) => JSON.parse(x));
  expect(JSON.stringify(data)).toContain('"BreadcrumbList"');
  expect(JSON.stringify(data), 'sample prices are never given to search engines').not.toContain('"Product"');
  const map = await (await request.get('/sitemap.xml')).text();
  expect(map).toContain('/products/butter-croissant');
  expect(map).not.toContain('/admin');
  expect((await request.get('/robots.txt')).status()).toBe(200);
  expect((await request.get('/products/nothing-here')).status()).toBe(404);
});
test('security headers, and every script carries the nonce', async ({ request }) => {
  const r = await request.get('/'),
    h = r.headers(),
    csp = h['content-security-policy']!;
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['x-powered-by']).toBeUndefined();
  const nonce = /'nonce-([^']+)'/.exec(csp)![1]!;
  expect(csp).not.toContain('unsafe-eval');
  for (const s of (await r.text()).match(/<script(?![^>]*ld\+json)[^>]*>/g)!) expect(s).toContain(nonce);
  expect((await request.get('/')).headers()['content-security-policy']).not.toContain(nonce);
});
