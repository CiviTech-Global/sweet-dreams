import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fill, soon } from '../help';
const pages = [
  '',
  'bakery/',
  'candy/',
  'ice-cream/',
  'menu/',
  'collections/winter-table/',
  'gifts/',
  'custom-cakes/',
  'about/',
  'contact/',
  'products/macarons/',
  'cart/',
  'checkout/',
  'legal/privacy/',
  'credits/',
  'brand/',
];
/** Notes every error and every file that does not arrive. */
const watch = (page: Page) => {
  const bad: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') bad.push(m.text());
  });
  page.on('pageerror', (e) => bad.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`);
  });
  return bad;
};
for (const width of [1280, 390])
  for (const p of pages)
    test(`whole and accessible at ${width}: /${p}`, async ({ page }) => {
      const bad = watch(page);
      await page.setViewportSize({ width, height: 860 });
      await page.goto(p);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.getByText('Ordering and forms are switched off.')).toBeVisible();
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < height; y += 800) {
        await page.evaluate((y) => scrollTo(0, y), y);
        await page.waitForTimeout(40);
      }
      await page.waitForLoadState('networkidle');
      expect(
        await page.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src)),
      ).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      expect(
        (
          await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
        ).violations.map((v) => `${v.id} ${v.nodes[0]?.target.join(' ')}`),
      ).toEqual([]);
      expect(bad).toEqual([]);
    });
test('search, options, basket and totals work, and checkout refuses to order', async ({ page }) => {
  const bad = watch(page);
  await page.goto('');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByLabel('Search for a treat').fill('macaron');
  await page
    .getByRole('dialog')
    .getByRole('link', { name: /Macaron collection/ })
    .click();
  await expect(page).toHaveURL(/\/sweet-dreams\/products\/macarons\/$/);
  await page.getByRole('radio', { name: /Box of 12/ }).check();
  await page.getByRole('button', { name: /add to basket/i }).click();
  await page.getByRole('button', { name: 'In your basket' }).first().click();
  await expect(page.getByRole('dialog')).toContainText('$34.00');
  await page
    .getByRole('dialog')
    .getByRole('link', { name: /checkout/i })
    .click();
  await expect(page.locator('.totals')).toContainText('$36.72');
  await expect(page.getByText('Ordering is not switched on yet.')).toBeVisible();
  await expect(page.getByRole('button', { name: /place order/i })).toBeDisabled();
  expect(bad).toEqual([]);
});
test('filters work and stay in the address', async ({ page }) => {
  await page.goto('menu/');
  await page.getByLabel('Search these products').fill('pistachio');
  await expect(page).toHaveURL(/\/sweet-dreams\/menu\/\?q=pistachio/);
  const n = await page.locator('.catalogue .card').count();
  expect(n).toBeGreaterThan(1);
  await page.reload();
  await expect(page.locator('.catalogue .card')).toHaveCount(n);
});
test('forms say that nothing is sent, and send nothing', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', (r) => {
    if (!['GET', 'HEAD'].includes(r.method())) posts.push(r.url());
  });
  await page.goto('custom-cakes/');
  await expect(page.getByText('nothing you type is sent')).toBeVisible();
  await fill(page, { 'Your name': 'Cake Person', 'Date of the event': soon(40) });
  await page.getByRole('button', { name: 'Send the request' }).click();
  await expect(page.getByText('This is a preview, so nothing was sent.')).toBeVisible();
  await page.goto('contact/');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('main').getByText('This is a preview, so nothing was sent.')).toBeVisible();
  await page.getByRole('contentinfo').getByRole('button', { name: 'Join the list' }).click();
  await expect(page.getByRole('contentinfo').getByText('This is a preview, so nothing was sent.')).toBeVisible();
  expect(posts).toEqual([]);
});
test('every link inside the site leads somewhere', async ({ request }) => {
  // The product grid is drawn in the browser, so its links are taken from the sitemap
  const map = [
    ...(await (await request.get('sitemap.xml')).text()).matchAll(/<loc>[^<]*\/sweet-dreams\/?([^<]*)<\/loc>/g),
  ].map((m) => (m[1] ? `${m[1]}/` : ''));
  const todo = [...new Set(['', ...map])],
    seen = new Set(todo),
    broken: string[] = [];
  while (todo.length)
    await Promise.all(
      todo.splice(0, 12).map(async (p) => {
        const r = await request.get(p);
        if (!r.ok()) return void broken.push(p);
        if (!(r.headers()['content-type'] ?? '').includes('html')) return;
        for (const [, h] of (await r.text()).matchAll(/<a [^>]*href="([^"#?]+)/g)) {
          if (/^(https?:|mailto:|tel:)/.test(h!)) continue;
          if (!h!.startsWith('/sweet-dreams')) {
            broken.push(`${p} -> ${h}`);
            continue;
          }
          const n = h!.slice(14);
          if (!seen.has(n)) {
            seen.add(n);
            todo.push(n);
          }
        }
      }),
    );
  expect(broken).toEqual([]);
  expect(seen.size).toBeGreaterThan(100);
});
test('search engines are kept away from the sample shop, and sharing pictures exist', async ({ page, request }) => {
  await page.goto('');
  expect(await page.locator('meta[name="robots"]').getAttribute('content')).toContain('noindex');
  const og = (await page.locator('meta[property="og:image"]').first().getAttribute('content'))!;
  expect(og).toContain('/sweet-dreams/renders/family.jpg');
  expect((await request.get(new URL(og).pathname)).ok()).toBe(true);
  expect((await request.get('nothing/')).status()).toBe(404);
});
