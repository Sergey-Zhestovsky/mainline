import { expect, test } from '@playwright/test';

test('Home loads with the header and asks for the first chapter', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Mainline' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapters' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Import Your First Chapter' })).toBeVisible();
});

test('Training goes back to Home when no session is saved', async ({ page }) => {
  await page.goto('/training');
  await expect(page).toHaveURL('/');
});
