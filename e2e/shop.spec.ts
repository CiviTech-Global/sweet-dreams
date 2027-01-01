import { expect, test } from '@playwright/test';
import { complaints, fill, signIn } from './help';

test('a visitor finds a treat, changes the basket and places a real order', async ({ page }) => {
  const bad = complaints(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A Lot of Happiness');
  await page.getByRole('link', { name: 'Explore our menu' }).click();
  await page.getByLabel('Search these products').fill('pistachio');
  await expect(page).toHaveURL(/q=pistachio/);
  await page.getByRole('link', { name: 'Macaron collection', exact: true }).click();
  await page.getByRole('radio', { name: /Box of 12/ }).check();
  await page.getByRole('radio', { name: 'Plum' }).check();
  await page.getByRole('button', { name: /add to basket/i }).click();
  await page.getByRole('button', { name: 'In your basket' }).first().click();
  const basket = page.getByRole('dialog');
  await expect(basket).toContainText('Macaron collection');
  await basket
    .getByRole('button', { name: /more|increase|add one/i })
    .first()
    .click();
  await expect(basket).toContainText('$68.00');
  await basket.getByRole('link', { name: /checkout/i }).click();
  await page.getByRole('radio', { name: 'Pay at the counter' }).check();
  await page.getByRole('button', { name: /place order/i }).click();
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused();
  await expect(page.getByLabel('Name', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  await fill(page, { Name: 'Test Person', Phone: '+1 555 0100' });
  await page.getByRole('main').getByLabel('Email', { exact: true }).fill('person@example.com');
  await page.getByRole('button', { name: /place order/i }).click();
  await expect(page).toHaveURL(/\/order\/[\w-]{32}/);
  await expect(page.getByRole('main')).toContainText('$73.44');
  const address = page.url();
  await signIn(page.request);
  await page.goto('/admin/orders');
  const order = page.locator('article', { hasText: 'person@example.com' });
  await expect(order).toContainText('Box of 12');
  await order.getByRole('button', { name: /confirm/i }).click();
  await expect(page.locator('article', { hasText: 'person@example.com' }).locator('.state')).toHaveText('confirmed');
  await page.goto(address);
  await expect(page.getByRole('main')).toContainText(/confirmed/i);
  expect(bad.filter((b) => !b.includes('422'))).toEqual([]);
});
test('a chocolate box is filled piece by piece', async ({ page }) => {
  await page.goto('/gifts');
  await page.getByRole('radio', { name: /^4 pieces/ }).check();
  for (const s of ['Salted caramel', 'Raspberry heart', 'Fresh mint'])
    await page.getByRole('button', { name: `Add ${s}` }).click();
  await expect(page.getByText('1 of 4 places left')).toBeVisible();
  await page.getByRole('button', { name: 'Take out Fresh mint' }).click();
  await expect(page.getByText('2 of 4 places left')).toBeVisible();
  await page.getByRole('button', { name: 'Surprise me' }).click();
  await page.getByRole('button', { name: /^Add to basket/ }).click();
  await page.getByRole('button', { name: 'In your basket' }).first().click();
  await expect(page.getByRole('dialog')).toContainText('Fill-your-own chocolate box');
});
test('filters stay in the address and can be cleared', async ({ page }) => {
  await page.goto('/menu');
  await expect(page.locator('.catalogue .card')).toHaveCount(24);
  await page.getByRole('button', { name: /show more/i }).click();
  await expect(page.locator('.catalogue .card')).toHaveCount(48);
  await page.getByRole('group', { name: 'Room' }).getByRole('button', { name: 'Ice Cream' }).click();
  await page.getByRole('button', { name: 'Sorbets' }).click();
  await expect(page.locator('.catalogue .card')).toHaveCount(2);
  await page.reload();
  await expect(page.locator('.catalogue .card')).toHaveCount(2);
  await page.getByLabel('Search these products').fill('zzzz');
  await expect(page.getByText('Nothing fits all of that')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.catalogue .card')).toHaveCount(24);
});
test('search opens, finds by ingredient and closes with Escape', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByLabel('Search for a treat').fill('hazelnut');
  await expect(page.getByRole('dialog').getByRole('link', { name: /Chocolate hazelnut gelato/ })).toBeVisible();
  await page.keyboard.press('Escape');
  /* the first press empties the box */ await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});
test('the ice cream counter works with arrow keys', async ({ page }) => {
  await page.goto('/ice-cream');
  const tab = page.getByRole('tab', { name: 'Vanilla bean' });
  await tab.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Dark chocolate chip' })).toBeFocused();
  await expect(page.getByRole('tabpanel')).toContainText('Dark chocolate chip');
  await page.getByRole('button', { name: 'Nutty' }).click();
  await expect(page.getByRole('tab')).toHaveCount(2);
});
test('delivery checks the postcode and asks for an address', async ({ page }) => {
  await page.goto('/products/shortbread');
  await page.getByRole('radio', { name: /Tin of 20/ }).check();
  await page.getByRole('button', { name: /add to basket/i }).click();
  await page.goto('/checkout');
  await page.getByRole('radio', { name: 'Local delivery' }).check();
  await page.getByLabel('Postcode').fill('90210');
  await expect(page.getByText(/do not deliver to that postcode/).first()).toBeVisible();
  await page.getByLabel('Postcode').fill('10012');
  await expect(page.locator('.totals')).toContainText('$5.00');
});
test('phone: the menu opens, and no page is wider than the screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  for (const p of [
    '/',
    '/bakery',
    '/candy',
    '/ice-cream',
    '/menu',
    '/gifts',
    '/custom-cakes',
    '/about',
    '/contact',
    '/products/butter-croissant',
    '/brand',
    '/credits',
  ]) {
    await page.goto(p);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), p).toBeLessThanOrEqual(0);
  }
  await page.goto('/');
  await page.getByRole('button', { name: /menu/i }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Candy' }).click();
  await expect(page).toHaveURL(/\/candy$/);
});
