import fs from 'node:fs';

import { failIdb } from '../support/faults';
import { PGN, readPgnFixture, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';

const ITALIAN_PGN = readPgnFixture('prd-example');
const ANNOTATED_PGN =
  '[Event "Annotated"]\n\n{Intro} 1. e4 $1 1... e5 (1... c5 {Sicilian}) 2. Nf3 *';

test.describe('Delete and export from the Chapter page', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
    await restoreBackup(home, {
      chapters: [
        { name: 'Italian Game', side: 'white', pgn: ITALIAN_PGN },
        { name: 'Scandinavian', side: 'black', pgn: PGN.oneLine },
        { name: 'Annotated', side: 'black', pgn: ANNOTATED_PGN },
        { name: 'Repeats', side: 'white', pgn: PGN.repeatedMove },
      ],
    });
  });

  test.describe('export', () => {
    test('saves the chapter as its name, with the PGN as stored', async ({ chapter, page }) => {
      await chapter.open('Italian Game');
      const download = page.waitForEvent('download');

      await chapter.clickChapterMenuItem('Export PGN');

      const file = await download;
      expect(file.suggestedFilename()).toBe('Italian Game.pgn');
      expect(fs.readFileSync(await file.path(), 'utf8')).toBe(ITALIAN_PGN);
    });

    test("saves one drill with the chapter's headers and its own comments only", async ({
      chapter,
      page,
    }) => {
      await chapter.open('Annotated');
      const download = page.waitForEvent('download');

      await chapter.clickDrillMenuItem('1.e4 c5', 'Export PGN');

      const file = await download;
      expect(file.suggestedFilename()).toBe('Annotated - 1.e4 c5.pgn');

      const text = fs.readFileSync(await file.path(), 'utf8');
      expect(text).toContain('[Event "Annotated"]');
      expect(text).toContain('{ Sicilian }');
      expect(text).not.toContain('e5');
      expect(text).not.toContain('Nf3');
    });
  });

  test.describe('delete a drill', () => {
    test("shows the drill's moves, and keeps it on Cancel", async ({ chapter, page }) => {
      await chapter.open('Italian Game');

      await chapter.clickDrillMenuItem('1.e4 c5 2.c3', 'Delete drill…');

      const dialog = page.getByRole('alertdialog', { name: 'Delete this drill?' });
      await expect(dialog).toContainText('Italian Game · 1.e4 c5 2.c3');
      await expect(dialog).toContainText('can’t be undone');

      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toBeHidden();
      await expect(chapter.drillRows).toHaveCount(3);
    });

    test('removes only that line, here and on Home, after a reload too', async ({
      chapter,
      home,
    }) => {
      await chapter.open('Italian Game');

      await chapter.deleteDrill('1.e4 c5 2.c3');

      await expect(chapter.drillRows).toHaveCount(2);
      await expect(chapter.drillCheckbox('1.e4 e5 2.Nf3')).toBeVisible();
      await expect(chapter.drillCheckbox('1.e4 c5 2.Nf3 d6')).toBeVisible();
      await expect(chapter.metaLine).toContainText('2 drills');

      await chapter.reload();
      await expect(chapter.drillRows).toHaveCount(2);

      await chapter.backLink.click();
      await expect(home.countLine).toHaveText('4 chapters · 7 drills');
    });

    test('leaves no new drill behind when a move is also written as its own variation', async ({
      chapter,
    }) => {
      await chapter.open('Repeats');
      await expect(chapter.drillRows).toHaveCount(2);

      await chapter.deleteDrill('1.e4 e5');

      await expect(chapter.drillRows).toHaveCount(1);
      await expect(chapter.drillCheckbox('1.d4 d5')).toBeVisible();
    });

    test("doesn't offer to delete a chapter's last drill", async ({ chapter, page }) => {
      await chapter.open('Scandinavian');

      await chapter.openDrillMenu('1.e4 e5');

      await expect(page.getByRole('menuitem', { name: 'Delete drill…' })).toBeDisabled();
    });

    test('keeps the drill and says so when storage refuses the change', async ({
      chapter,
      home,
      page,
    }) => {
      await chapter.open('Italian Game');
      await failIdb(page, { store: 'chapters', operation: 'put', errorName: 'UnknownError' });

      await chapter.deleteDrill('1.e4 c5 2.c3');

      await expect(home.toast('The drill could not be deleted')).toBeVisible();
      await expect(chapter.drillRows).toHaveCount(3);

      await chapter.reload();
      await expect(chapter.drillRows).toHaveCount(3);
    });
  });

  test.describe('delete the chapter', () => {
    test('asks as Home does, and stays on Cancel', async ({ chapter, page }) => {
      await chapter.open('Italian Game');

      await chapter.clickChapterMenuItem('Delete chapter…');

      const dialog = page.getByRole('alertdialog', { name: 'Delete "Italian Game"?' });
      await expect(dialog).toContainText(
        'The chapter and its 3 drills will be deleted from this device.',
      );

      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toBeHidden();
      await expect(chapter.heading).toHaveText('Italian Game');
    });

    test("deletes it and goes back to Home's search", async ({ chapter, home, page }) => {
      await home.goto('?q=i');
      await chapter.open('Italian Game');

      await chapter.clickChapterMenuItem('Delete chapter…');
      await page.getByRole('button', { name: 'Delete chapter' }).click();

      await expect(home.heading).toBeVisible();
      await expect(home.searchInput).toHaveValue('i');
      await expect(home.row('Italian Game')).toHaveCount(0);
      await expect(chapter.notFoundHeading).toBeHidden();
    });

    test('keeps the chapter and says so when storage refuses the delete', async ({
      chapter,
      home,
      page,
    }) => {
      await chapter.open('Italian Game');
      await failIdb(page, { store: 'chapters', operation: 'delete', errorName: 'UnknownError' });

      await chapter.clickChapterMenuItem('Delete chapter…');
      await page.getByRole('button', { name: 'Delete chapter' }).click();

      await expect(home.toast('"Italian Game" could not be deleted')).toContainText(
        'Something went wrong. Try again.',
      );
      await expect(chapter.heading).toHaveText('Italian Game');
      await expect(chapter.drillRows).toHaveCount(3);
    });
  });
});
