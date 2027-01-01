import { expect, request, test } from '@playwright/test';
import sharp from 'sharp';
import { fill, owner, signIn, soon } from './help';

test('a custom cake request with a picture reaches staff, and only staff', async ({ page, playwright, baseURL }) => {
  await page.goto('/custom-cakes?for=Wedding%20cake');
  await expect(page.getByLabel('What is it for?')).toHaveValue('Wedding cake');
  await fill(page, {
    'Your name': 'Cake Person',
    Phone: '+1 555 0101',
    'Date of the event': soon(40),
    'Number of guests': '60',
    'What would you like?': 'Three tiers',
    'Describe the design': 'White, with real flowers',
  });
  await page.getByRole('main').getByLabel('Email', { exact: true }).fill('cake@example.com');
  await page.getByLabel(/^Budget/).selectOption({ index: 3 });
  await page.getByLabel(/Reference pictures/).setInputFiles({
    name: 'idea.png',
    mimeType: 'image/png',
    buffer: await sharp({ create: { width: 400, height: 300, channels: 3, background: '#f4c8be' } })
      .png()
      .toBuffer(),
  });
  await page.getByRole('button', { name: 'Send the request' }).click();
  await expect(page.getByText(/Request \d+ is with us/)).toBeVisible();
  await signIn(page.request);
  await page.goto('/admin/inquiries');
  const item = page.locator('article', { hasText: 'cake@example.com' });
  await expect(item).toContainText('White, with real flowers');
  const src = (await item
    .locator('a[href*="/api/admin/files/"], img[src*="/api/admin/files/"]')
    .first()
    .evaluate((e) => e.getAttribute('href') ?? e.getAttribute('src')))!;
  expect((await page.request.get(src)).headers()['content-type']).toBe('image/jpeg');
  const stranger = await playwright.request.newContext({ baseURL });
  expect((await stranger.get(src)).status()).toBe(401);
});
test('messages and the newsletter are stored, with consent', async ({ page }) => {
  await page.goto('/contact');
  await fill(page, { 'Your name': 'Curious Person', 'Your message': 'Do you have parking?' });
  await page.getByRole('main').getByLabel('Email', { exact: true }).fill('curious@example.com');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('main').getByRole('status').filter({ hasText: /./ }).first()).toBeVisible();
  const r = page.request;
  expect((await r.post('/api/newsletter', { data: { email: 'list@example.com', agree: false } })).status()).toBe(422);
  const foot = page.getByRole('contentinfo');
  await foot.getByLabel('Email', { exact: true }).fill('list@example.com');
  await foot.getByRole('checkbox').check();
  await foot.getByRole('button', { name: 'Join the list' }).click();
  await expect(foot.getByText(/thank|on the list/i)).toBeVisible();
  await signIn(r);
  await page.goto('/admin/messages');
  await expect(page.getByText('Do you have parking?')).toBeVisible();
  expect(await (await r.get('/api/admin/subscribers')).text()).toContain('"list@example.com"');
});
test('the owner adds a product with a picture, and it appears in the shop', async ({ page }) => {
  await signIn(page.request);
  await page.goto('/admin/products/new');
  const main = page.getByRole('main');
  await main.getByLabel('Name', { exact: true }).first().fill('Test plum tart');
  await main.getByLabel('Web address').fill('test-plum-tart');
  await main.getByLabel('Category').selectOption('tarts');
  await main.getByLabel('Short description').fill('Only for testing.');
  await main.getByLabel('Full description').fill('A tart made by a test.');
  await main.getByLabel('Price', { exact: true }).fill('12.50');
  await main.getByLabel('Status').selectOption('available');
  await main.getByLabel('Add a picture').setInputFiles({
    name: 'tart.jpg',
    mimeType: 'image/jpeg',
    buffer: await sharp({ create: { width: 900, height: 900, channels: 3, background: '#7a2c4b' } })
      .jpeg()
      .toBuffer(),
  });
  await expect(main.locator('.pics-edit img')).toHaveCount(1);
  await main.locator('.pics-edit').getByLabel('What it shows').fill('Plum tart');
  await main.getByRole('button', { name: 'Save product' }).click();
  await expect(page).toHaveURL(/\/admin\/products(\/[0-9a-f-]{36})?$/);
  await page.goto('/products/test-plum-tart');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Test plum tart');
  await expect(page.getByRole('main')).toContainText('$12.50');
  await expect(page.getByAltText('Plum tart').first()).toBeVisible();
});
test('staff can work, but only owners change the shop', async ({ page, playwright, baseURL }) => {
  await signIn(page.request);
  await page.goto('/admin/team');
  await page.getByLabel('Name', { exact: true }).fill('Sam');
  await page.getByLabel('Email', { exact: true }).fill('sam@example.com');
  await page.getByLabel('First password').fill('short');
  await page.getByRole('button', { name: 'Add to the team' }).click();
  await expect(page.getByText('Use at least 12 characters')).toBeVisible();
  await page.getByLabel('First password').fill('a long enough one');
  await page.getByRole('button', { name: 'Add to the team' }).click();
  await expect(page.getByRole('heading', { name: 'Sam' })).toBeVisible();
  const sam = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { origin: baseURL! } });
  await signIn(sam, { email: 'sam@example.com', password: 'a long enough one' });
  for (const [m, u] of [
    ['PUT', 'settings'],
    ['POST', 'products'],
    ['PUT', 'collections'],
    ['GET', 'subscribers'],
    ['POST', 'team'],
    ['POST', 'pictures'],
  ] as const)
    expect((await sam.fetch(`/api/admin/${u}`, { method: m, ...(m === 'GET' ? {} : { data: {} }) })).status(), u).toBe(
      403,
    );
  expect((await sam.get('/admin/store')).url()).toMatch(/\/admin$/);
  expect((await sam.get('/admin/orders')).status()).toBe(200);
  await page.locator('article', { hasText: 'sam@example.com' }).getByLabel('New password').fill('another long one');
  await page
    .locator('article', { hasText: 'sam@example.com' })
    .getByRole('button', { name: 'Change password' })
    .click();
  await expect.poll(async () => (await sam.get('/admin/orders')).url()).toContain('/admin/login');
});
test('strangers get nothing', async ({ playwright, baseURL }) => {
  const r = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { origin: baseURL! } }),
    id = '00000000-0000-4000-8000-000000000000';
  for (const [m, u] of [
    ['PUT', 'settings'],
    ['POST', 'products'],
    ['PATCH', `products/${id}`],
    ['PUT', `products/${id}`],
    ['DELETE', `products/${id}`],
    ['PATCH', `orders/${id}`],
    ['PATCH', `inquiries/${id}`],
    ['PATCH', `messages/${id}`],
    ['PUT', 'collections'],
    ['POST', 'pictures'],
    ['GET', 'subscribers'],
    ['POST', 'team'],
    ['PATCH', `team/${id}`],
    ['DELETE', `team/${id}`],
  ] as const)
    expect(
      (await r.fetch(`/api/admin/${u}`, { method: m, ...(m === 'GET' ? {} : { data: {} }) })).status(),
      `${m} ${u}`,
    ).toBe(401);
  for (const p of ['', '/orders', '/products', '/store', '/team', '/messages', '/inquiries'])
    expect((await r.get(`/admin${p}`)).url()).toContain('/admin/login');
  expect((await r.post('/api/admin/session', { data: { ...owner, password: 'wrong wrong wrong' } })).status()).toBe(
    401,
  );
  const other = await request.newContext({ baseURL, extraHTTPHeaders: { origin: 'https://evil.example' } });
  expect((await other.post('/api/admin/session', { data: owner })).status()).toBe(403);
});
