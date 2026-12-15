import { expect, test } from '@playwright/test';

test('the hello page loads', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Hello, Mainline' })).toBeVisible();
});
