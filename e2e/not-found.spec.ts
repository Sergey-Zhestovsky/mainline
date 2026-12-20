import { expect, test } from './support/test';

test.describe('Page not found', () => {
  test('shows under the app header for an unknown address, and leads to Chapters', async ({
    home,
    page,
  }) => {
    await page.goto('/no-such-page');

    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Backup', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Go to Chapters' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(home.emptyState).toBeVisible();
  });
});
