import fs from 'node:fs';

import { failIdbOnNextLoad, removeIndexedDb } from './support/faults';
import type { HomePage } from './support/home-page';
import { PGN, restoreBackup } from './support/seed';
import { expect, test } from './support/test';

/** The app's version, which the error details name. */
const APP_VERSION = (JSON.parse(fs.readFileSync('package.json', 'utf8')) as { version: string })
  .version;

const CHAPTER_NAMES = ['Kept two', 'Kept one'];

/** Saves two chapters, then reloads with their read failing, so the app crashes. */
const crashOnReload = async (home: HomePage) => {
  await home.goto();
  await restoreBackup(home, {
    chapters: [
      { name: 'Kept one', side: 'white', pgn: PGN.oneLine, createdAt: '2026-01-01T10:00:00.000Z' },
      {
        name: 'Kept two',
        side: 'black',
        pgn: PGN.otherLine,
        createdAt: '2026-01-02T10:00:00.000Z',
      },
    ],
  });
  await failIdbOnNextLoad(home.page, {
    store: 'chapters',
    operation: 'getAll',
    errorName: 'UnknownError',
  });
  await home.page.reload();
};

test.describe('Error pages', () => {
  test.describe('after a crash', () => {
    test.beforeEach(async ({ home }) => {
      await crashOnReload(home);
    });

    test('replaces the whole app and shows what went wrong', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Backup', exact: true })).toBeHidden();

      const alert = page.getByRole('alert');
      await expect(alert).toContainText('so reloading is safe');
      await expect(alert).not.toContainText('RepositoryError');

      const details = page.locator('pre');
      await expect(details).toContainText('RepositoryError');
      await expect(details).toContainText(`Mainline ${APP_VERSION}`);
      await expect(
        page.getByRole('link', { name: 'report the problem on GitHub' }),
      ).toHaveAttribute('href', /github\.com\/.+\/issues\/new$/);
    });

    test('copies the details for a bug report', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);

      await page.getByRole('button', { name: 'Copy' }).click();

      await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
      // The Windows clipboard turns line breaks into CRLF.
      const copied = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll(
        '\r\n',
        '\n',
      );
      expect(copied).toBe(await page.locator('pre').textContent());
      expect(copied).toContain(`Mainline ${APP_VERSION}`);
    });

    test('brings the app back with every chapter on Reload', async ({ home, page }) => {
      await page.getByRole('button', { name: 'Reload' }).click();

      await expect(home.rowNames).toHaveText(CHAPTER_NAMES);
    });

    test('brings the app back with every chapter from the app name', async ({ home, page }) => {
      await page.getByRole('link', { name: 'Mainline' }).click();

      await expect(home.rowNames).toHaveText(CHAPTER_NAMES);
    });
  });

  test('keeps the theme the user picked', async ({ home, page }) => {
    await home.goto();
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await crashOnReload(home);

    await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    // Checks the background too, so the page really draws in the dark theme.
    await expect(page.locator('body > #root > div').first()).toHaveCSS(
      'background-color',
      'rgb(19, 17, 15)',
    );
  });

  test.describe('when site storage is blocked', () => {
    test('asks to allow it, and shows nothing else of the app', async ({ page }) => {
      await removeIndexedDb(page);

      await page.goto('/');

      await expect(page.getByRole('heading', { name: 'Site storage is blocked' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible();
      await expect(page.getByText('Error details')).toBeHidden();
      await expect(page.getByRole('link', { name: /GitHub/ })).toBeHidden();
      await expect(page.getByRole('button', { name: 'Backup', exact: true })).toBeHidden();
    });
  });
});
