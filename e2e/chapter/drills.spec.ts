import type { Locator } from '@playwright/test';

import { failPgnWorker } from '../support/faults';
import { patchRawRow, PGN, readPgnFixture, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';

/** The drills of the prd-example fixture, by name, in PGN order. */
const ITALIAN_DRILLS = ['1.e4 e5 2.Nf3', '1.e4 c5 2.Nf3 d6', '1.e4 c5 2.c3'];

test.describe('List and select drills', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
    await restoreBackup(home, {
      chapters: [
        { name: 'Italian Game', side: 'white', pgn: readPgnFixture('prd-example') },
        { name: 'Six lines', side: 'black', pgn: PGN.sixLines },
        {
          name: 'Long line',
          side: 'white',
          pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 *',
        },
      ],
    });
  });

  test.describe('listing', () => {
    test('lists one row per drill in PGN order, with its length and moves', async ({ chapter }) => {
      await chapter.open('Italian Game');

      await expect(chapter.drillRows).toHaveCount(3);

      for (const [index, name] of ITALIAN_DRILLS.entries()) {
        const row = chapter.drillRows.nth(index);
        await expect(row.getByRole('checkbox', { name: `Select ${name}` })).toBeVisible();
        await expect(row).toContainText('2 moves');
      }
    });

    test('names a long drill by its last two moves and shows all of them', async ({ chapter }) => {
      await chapter.open('Long line');

      const row = chapter.drillRow('… 4.Nxd4 Nf6 5.Nc3 a6');
      await expect(row).toContainText('5 moves');
      await expect(row).toContainText('1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6');
    });
  });

  test.describe('boards', () => {
    /** Reads where the white king stands in a row's board picture, as "x,y" from the top left. */
    const readWhiteKing = async (board: Locator) => {
      const picture = board.locator('img');
      await expect(picture).toHaveAttribute('src', /^data:image\/svg\+xml,/);
      const svg = decodeURIComponent((await picture.getAttribute('src'))!.split(',')[1]!);
      const [, x, y] = /<use href="#wK" x="(\d)" y="(\d)"/.exec(svg)!;
      return `${x},${y}`;
    };

    test("shows each drill's last position, with white at the bottom", async ({ chapter }) => {
      await chapter.open('Italian Game');

      const boards = chapter.drills.getByRole('img', { name: 'Last position of the drill' });
      await expect(boards).toHaveCount(3);
      // The king on e1, in the bottom row.
      expect(await readWhiteKing(boards.first())).toBe('4,7');
    });

    test('turns the boards of a Black chapter, with black at the bottom', async ({ chapter }) => {
      await chapter.open('Six lines');

      const board = chapter.drills.getByRole('img', { name: 'Last position of the drill' }).first();
      // The king on e1, now in the top row and mirrored.
      expect(await readWhiteKing(board)).toBe('3,0');
    });
  });

  test.describe('selecting', () => {
    test('counts the checked drills on Learn selected and Train selected', async ({ chapter }) => {
      await chapter.open('Italian Game');
      await expect(chapter.learnSelectedButton).toBeDisabled();
      await expect(chapter.trainSelectedButton).toBeDisabled();

      await chapter.drillCheckbox(ITALIAN_DRILLS[0]!).check();
      await chapter.drillCheckbox(ITALIAN_DRILLS[2]!).check();

      await expect(chapter.learnSelectedButton).toHaveText('Learn selected · 2');
      await expect(chapter.trainSelectedButton).toHaveText('Train selected · 2');
      await expect(chapter.trainSelectedButton).toBeEnabled();
    });

    test('selects and deselects every drill', async ({ chapter }) => {
      await chapter.open('Italian Game');
      await expect(chapter.selectAll).toHaveAccessibleName('Select all 3');

      await chapter.selectAll.check();

      for (const name of ITALIAN_DRILLS) await expect(chapter.drillCheckbox(name)).toBeChecked();
      await expect(chapter.selectAll).toHaveAccessibleName('Deselect all 3');

      await chapter.selectAll.uncheck();
      await expect(chapter.trainSelectedButton).toBeDisabled();
    });

    test('keeps the select bar in view below the header while the drills scroll', async ({
      chapter,
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 520 });
      await chapter.open('Six lines');

      await chapter.drillRows.last().scrollIntoViewIfNeeded();
      await expect(chapter.selectAll).toBeInViewport();

      const header = await page.getByRole('banner').boundingBox();
      const selectAll = await chapter.selectAll.boundingBox();
      expect(selectAll!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
    });
  });

  test.describe('when the drills cannot be read', () => {
    test('says so, and still shows the stored PGN so it can be fixed', async ({
      chapter,
      page,
    }) => {
      await chapter.open('Italian Game');
      const id = page.url().split('/').pop()!;

      await patchRawRow(page, 'chapters', id, { pgn: '1. e4 e5 2. Ke3 *' });
      await chapter.reload();

      await expect(chapter.drillsError).toContainText('The drills could not be read');
      await expect(chapter.drillRows).toHaveCount(0);
      await expect(chapter.details).toContainText('1. e4 e5 2. Ke3 *');
    });

    test('asks to reload when the parser crashes', async ({ chapter, page }) => {
      await failPgnWorker(page, 'crash');

      await chapter.open('Italian Game');

      await expect(chapter.drillsError).toContainText('Reload the page');
    });
  });
});
