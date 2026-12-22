import fs from 'node:fs';

import { failIdb } from '../support/faults';
import { PGN, readPgnFixture, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';

const ITALIAN_PGN = readPgnFixture('prd-example');

test.describe('Delete and export a chapter', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
    await restoreBackup(home, {
      chapters: [
        { name: 'Italian Game', side: 'white', pgn: ITALIAN_PGN },
        { name: 'Scandinavian', side: 'black', pgn: PGN.oneLine },
      ],
    });
  });

  test.describe('delete', () => {
    test('names the chapter and its drills, and keeps it on Cancel', async ({ home }) => {
      await home.clickChapterMenuItem('Italian Game', 'Delete chapter…');

      const dialog = home.page.getByRole('alertdialog', { name: 'Delete "Italian Game"?' });
      await expect(dialog).toContainText(
        'The chapter and its 3 drills will be deleted from this device.',
      );
      await expect(dialog).toContainText('This can’t be undone');

      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toBeHidden();
      await expect(home.rowNames).toHaveCount(2);
    });

    test('removes the chapter and updates the totals', async ({ home }) => {
      await home.deleteChapter('Italian Game');

      await expect(home.rowNames).toHaveText(['Scandinavian']);
      await expect(home.countLine).toHaveText('1 chapter · 1 drill');
    });

    test('keeps it deleted after a reload', async ({ home }) => {
      await home.deleteChapter('Italian Game');

      await home.reload();

      await expect(home.rowNames).toHaveText(['Scandinavian']);
    });

    test('asks for the first chapter again after the last one is deleted', async ({ home }) => {
      await home.deleteChapter('Italian Game');
      await home.deleteChapter('Scandinavian');

      await expect(home.emptyState).toBeVisible();
    });

    test('keeps the chapter and says so when storage refuses the delete', async ({
      home,
      page,
    }) => {
      await failIdb(page, { store: 'chapters', operation: 'delete', errorName: 'UnknownError' });

      await home.clickChapterMenuItem('Italian Game', 'Delete chapter…');
      await home.confirmDialog.getByRole('button', { name: 'Delete chapter' }).click();

      await expect(home.toast('"Italian Game" could not be deleted')).toContainText(
        'Something went wrong. Try again.',
      );
      await expect(home.row('Italian Game')).toBeVisible();
      await expect(home.countLine).toHaveText('2 chapters · 4 drills');
    });
  });

  test.describe('export', () => {
    test('saves the chapter as its name, with the PGN as stored', async ({ home, page }) => {
      const download = page.waitForEvent('download');

      await home.clickChapterMenuItem('Italian Game', 'Export PGN');

      const file = await download;
      expect(file.suggestedFilename()).toBe('Italian Game.pgn');
      expect(fs.readFileSync(await file.path(), 'utf8')).toBe(ITALIAN_PGN);
    });

    test('drops the characters file names cannot hold', async ({ home, page }) => {
      const name = 'Sicilian: 6.Be3 / 6.Bg5?';
      await restoreBackup(home, { chapters: [{ name, side: 'black', pgn: PGN.oneLine }] });
      const download = page.waitForEvent('download');

      await home.clickChapterMenuItem(name, 'Export PGN');

      expect((await download).suggestedFilename()).toBe('Sicilian 6.Be3 6.Bg5.pgn');
    });
  });
});
