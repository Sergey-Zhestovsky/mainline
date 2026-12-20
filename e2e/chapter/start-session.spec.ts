import type { ChapterPage } from '../support/chapter-page';
import { fillStorage } from '../support/faults';
import type { HomePage } from '../support/home-page';
import { PGN, readPgnFixture, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';

/** The drills of the prd-example fixture, by name, in PGN order. */
const ITALIAN_DRILLS = ['1.e4 e5 2.Nf3', '1.e4 c5 2.Nf3 d6', '1.e4 c5 2.c3'];

/**
 * Reads how many drills the saved session holds. Starting another session shows it in the
 * warning; Cancel keeps the saved session as it was.
 */
const readSavedDrillCount = async (home: HomePage, chapter: ChapterPage) => {
  await home.goHome();
  await chapter.open('Scandinavian');
  await chapter.trainChapterButton.click();

  const warning = chapter.page.getByRole('alertdialog', { name: 'Start a new session?' });
  await expect(warning).toContainText(/0 of \d+ drills? done/);
  const text = await warning.textContent();
  await warning.getByRole('button', { name: 'Cancel' }).click();

  return Number(/0 of (\d+) drills? done/.exec(text ?? '')?.[1]);
};

test.describe('Start a session from the Chapter page', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
    await restoreBackup(home, {
      chapters: [
        { name: 'Italian Game', side: 'white', pgn: readPgnFixture('prd-example') },
        { name: 'Scandinavian', side: 'black', pgn: PGN.oneLine },
        { name: 'Open Both', side: 'both', pgn: PGN.twoLines },
      ],
    });
  });

  test.describe('starting', () => {
    test('trains a one-drill chapter at once', async ({ chapter, page }) => {
      await chapter.open('Scandinavian');

      await chapter.trainChapterButton.click();

      await expect(page).toHaveURL(/\/training$/);
    });

    test('trains every drill of the chapter, asking for the order only', async ({
      chapter,
      home,
      page,
    }) => {
      await chapter.open('Italian Game');

      await chapter.trainChapterButton.click();
      await expect(home.startPopover.getByText('Order')).toBeVisible();
      await expect(home.startPopover.getByText('Side', { exact: true })).toBeHidden();
      await home.startPopover.getByRole('button', { name: 'Start' }).click();

      await expect(page).toHaveURL(/\/training$/);
      expect(await readSavedDrillCount(home, chapter)).toBe(3);
    });

    test('learns every drill of the chapter', async ({ chapter, home, page }) => {
      await chapter.open('Italian Game');

      await chapter.learnChapterButton.click();
      await home.startPopover.getByRole('button', { name: 'Start' }).click();

      await expect(page).toHaveURL(/\/training$/);
      expect(await readSavedDrillCount(home, chapter)).toBe(3);
    });

    test("trains only the drill whose row's Train is clicked", async ({ chapter, home, page }) => {
      await chapter.open('Italian Game');

      await chapter.drillTrainButton(ITALIAN_DRILLS[1]!).click();

      await expect(page).toHaveURL(/\/training$/);
      expect(await readSavedDrillCount(home, chapter)).toBe(1);
    });

    test("learns only the drill whose row's Learn is clicked", async ({ chapter, page }) => {
      await chapter.open('Italian Game');

      await chapter.drillLearnButton(ITALIAN_DRILLS[2]!).click();

      await expect(page).toHaveURL(/\/training$/);
    });

    test('trains only the checked drills', async ({ chapter, home, page }) => {
      await chapter.open('Italian Game');
      await chapter.drillCheckbox(ITALIAN_DRILLS[0]!).check();
      await chapter.drillCheckbox(ITALIAN_DRILLS[2]!).check();

      await chapter.trainSelectedButton.click();
      await home.startPopover.getByRole('button', { name: 'Start' }).click();

      await expect(page).toHaveURL(/\/training$/);
      expect(await readSavedDrillCount(home, chapter)).toBe(2);
    });

    test('asks for the side on a Both chapter', async ({ chapter, home }) => {
      await chapter.open('Open Both');

      await chapter.trainChapterButton.click();

      await expect(home.startPopover.getByText('Side', { exact: true })).toBeVisible();
    });

    test('warns before replacing a saved session, and stays on Cancel', async ({
      chapter,
      home,
      page,
    }) => {
      await chapter.open('Scandinavian');
      await chapter.trainChapterButton.click();
      await expect(page).toHaveURL(/\/training$/);
      await home.goHome();
      await chapter.open('Italian Game');

      await chapter.drillTrainButton(ITALIAN_DRILLS[0]!).click();
      const warning = page.getByRole('alertdialog', { name: 'Start a new session?' });
      await expect(warning).toContainText('0 of 1 drills done');
      await warning.getByRole('button', { name: 'Cancel' }).click();

      await expect(warning).toBeHidden();
      await expect(page).toHaveURL(/\/chapters\//);
      await expect(home.resumeButton).toBeVisible();
    });
  });

  test.describe('when starting fails', () => {
    test('stays on the chapter with an error, and saves no session', async ({
      chapter,
      home,
      page,
    }) => {
      await chapter.open('Scandinavian');
      await fillStorage(page, 'session');
      await fillStorage(page, 'sessionDrills');

      await chapter.trainChapterButton.click();

      await expect(home.toastsOfTone('error')).toBeVisible();
      await expect(page).toHaveURL(/\/chapters\//);
      await expect(home.resumeButton).toBeHidden();
    });

    test('drops a checked drill from the count once it is deleted', async ({ chapter }) => {
      await chapter.open('Italian Game');
      await chapter.drillCheckbox(ITALIAN_DRILLS[0]!).check();
      await chapter.drillCheckbox(ITALIAN_DRILLS[2]!).check();

      await chapter.deleteDrill(ITALIAN_DRILLS[2]!);

      await expect(chapter.drillRows).toHaveCount(2);
      await expect(chapter.trainSelectedButton).toHaveText('Train selected · 1');
    });
  });
});
