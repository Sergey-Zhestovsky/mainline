import { PGN, importChapter, readPgnFixture } from '../support/seed';
import { expect, test } from '../support/test';

test.describe('Home empty state', () => {
  test('asks for the first chapter and shows nothing else on a first visit', async ({ home }) => {
    await home.goto();

    await expect(home.emptyState).toBeVisible();
    await expect(home.addChapterButton).toBeVisible();
    await expect(home.countLine).toBeHidden();
    await expect(home.searchInput).toBeHidden();
    await expect(home.sideFilter).toBeHidden();
    await expect(home.trainSelectedButton).toBeHidden();
    await expect(home.page.getByRole('table')).toBeHidden();
  });

  test('shows the list instead after the first import', async ({ home }) => {
    await home.goto();
    await importChapter(home, { pgn: readPgnFixture('prd-example'), name: 'First' });

    await expect(home.emptyState).toBeHidden();
    await expect(home.countLine).toHaveText('1 chapter · 3 drills');
    await expect(home.page.getByRole('table')).toBeVisible();
    await expect(home.rowNames).toHaveText(['First']);
  });

  test('keeps an imported chapter after a reload', async ({ home }) => {
    await home.goto();
    await importChapter(home, { pgn: PGN.oneLine, name: 'Kept' });

    await home.reload();

    await expect(home.rowNames).toHaveText(['Kept']);
  });

  test('never flashes the empty state while saved chapters load', async ({ home, page }) => {
    await home.goto();
    await importChapter(home, { pgn: PGN.oneLine, name: 'Saved' });

    // Watches every change to the page from the first paint, so even a brief flash is caught.
    await page.addInitScript(() => {
      const flag = window as unknown as { __sawEmptyState: boolean };
      flag.__sawEmptyState = false;

      new MutationObserver(() => {
        if (document.body?.textContent?.includes('Import Your First Chapter')) {
          flag.__sawEmptyState = true;
        }
      }).observe(document, { childList: true, subtree: true, characterData: true });
    });

    await home.reload();
    await expect(home.rowNames).toHaveText(['Saved']);

    const sawEmptyState = await page.evaluate(() => {
      return (window as unknown as { __sawEmptyState: boolean }).__sawEmptyState;
    });

    expect(sawEmptyState).toBe(false);
  });
});
