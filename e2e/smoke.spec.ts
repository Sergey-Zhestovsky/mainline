import { expect, test } from '@playwright/test';

test('Home loads with the header and the sample chapter', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Mainline' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapters' })).toBeVisible();
  // A new database holds one sample chapter.
  await expect(page.getByRole('rowheader', { name: 'Italian Game: Evans Gambit' })).toBeVisible();
});

test('Training goes back to Home when no session is saved', async ({ page }) => {
  await page.goto('/training');
  await expect(page).toHaveURL('/');
});
