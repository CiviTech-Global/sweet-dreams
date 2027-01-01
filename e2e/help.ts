import { expect, type APIRequestContext, type Page } from '@playwright/test';
export const owner = { email: 'owner@example.com', password: 'test only password' };
export const signIn = async (r: APIRequestContext, who = owner) =>
  expect((await r.post('/api/admin/session', { data: who })).status()).toBe(200);
/** Collects anything the browser complains about, including blocked scripts. */
export const complaints = (page: Page) => {
  const list: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') list.push(m.text());
  });
  page.on('pageerror', (e) => list.push(e.message));
  return list;
};
export const fill = async (page: Page, values: Record<string, string>) => {
  for (const [label, v] of Object.entries(values))
    await page.getByRole('main').getByLabel(label, { exact: true }).fill(v);
};
export const soon = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
