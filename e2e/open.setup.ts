import { expect, test } from '@playwright/test';
import { signIn } from './help';
test('a new shop takes no orders until the owner opens it', async ({ page }) => {
  await page.goto('/products/shortbread');
  await page.getByRole('button', { name: /add to basket/i }).click();
  await page.goto('/checkout');
  await expect(page.getByText('Ordering is not switched on yet.')).toBeVisible();
  await expect(page.getByRole('button', { name: /place order|continue to payment/i })).toBeDisabled();
  await signIn(page.request);
  await page.goto('/admin/store');
  await page.getByLabel(/accept online orders/i).check();
  await page.getByRole('button', { name: 'Save store settings' }).click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await page.goto('/checkout');
  await expect(page.getByRole('button', { name: /place order|continue to payment/i })).toBeEnabled({ timeout: 15_000 });
});
