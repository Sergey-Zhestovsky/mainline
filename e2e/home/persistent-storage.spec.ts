import type { Page } from '@playwright/test';

import { PGN, buildBackup, chooseBackupFile, importChapter } from '../support/seed';
import { expect, test } from '../support/test';

/** Counts the app's requests for persistent storage, which the browser leaves ungranted. */
const watchPersistRequests = async (page: Page) => {
  await page.addInitScript(() => {
    const target = window as unknown as { persistRequests: number };
    target.persistRequests = 0;

    StorageManager.prototype.persisted = async () => false;

    StorageManager.prototype.persist = async () => {
      target.persistRequests += 1;
      return false;
    };
  });
};

/** Reads how many times the app asked for persistent storage. */
const countPersistRequests = async (page: Page) => {
  return page.evaluate(() => (window as unknown as { persistRequests: number }).persistRequests);
};

test.describe('Persistent storage', () => {
  test.beforeEach(async ({ home, page }) => {
    await watchPersistRequests(page);
    await home.goto();
  });

  test('is not asked for when the page loads', async ({ home, page }) => {
    await expect(home.emptyState).toBeVisible();

    expect(await countPersistRequests(page)).toBe(0);
  });

  test('is asked for once the first chapter is saved', async ({ home, page }) => {
    await importChapter(home, { pgn: PGN.oneLine, name: 'First chapter' });
    await expect(home.rowNames).toHaveText(['First chapter']);

    await expect.poll(() => countPersistRequests(page)).toBe(1);
  });

  test('is asked for once a backup is restored', async ({ home, page }) => {
    await chooseBackupFile(
      home,
      buildBackup({ chapters: [{ name: 'Restored', side: 'white', pgn: PGN.oneLine }] }),
    );
    await expect(home.rowNames).toHaveText(['Restored']);

    await expect.poll(() => countPersistRequests(page)).toBe(1);
  });
});
