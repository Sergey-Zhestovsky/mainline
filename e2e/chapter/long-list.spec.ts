import type { Locator } from '@playwright/test';

import type { ChapterPage } from '../support/chapter-page';
import type { HomePage } from '../support/home-page';
import { PGN, readPgnFixture, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';

/** The first drill of the 200-drills fixture. */
const FIRST_DRILL = '1.c4 a5 2.a3';

/** Reads a drill's name from its row's checkbox. */
const readDrillName = async (row: Locator) => {
  const label = await row.getByRole('checkbox').getAttribute('aria-label');
  return (label ?? '').replace(/^Select /, '');
};

/** Reads where a row stands in the whole list, counted from 1. */
const readPosition = async (row: Locator) => Number(await row.getAttribute('aria-posinset'));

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

test.describe('A chapter with a long list of drills', () => {
  test.beforeEach(async ({ home, chapter }) => {
    await home.goto();
    await restoreBackup(home, {
      chapters: [
        { name: '200 drills', side: 'both', pgn: readPgnFixture('200-drills') },
        { name: 'Scandinavian', side: 'black', pgn: PGN.oneLine },
      ],
    });
    await chapter.open('200 drills');
    await expect(chapter.metaLine).toContainText('200 drills');
    // The count comes with the chapter, but the rows only after its PGN is parsed. End pressed
    // before them finds nothing to scroll.
    await expect(chapter.drillCheckbox(FIRST_DRILL)).toBeVisible();
  });

  test('shows the first drills at once, and the last one when scrolled to', async ({
    chapter,
    page,
  }) => {
    expect(await chapter.drillRows.count()).toBeLessThan(60);

    await page.keyboard.press('End');

    const last = chapter.drillRows.last();
    await expect(last).toHaveAttribute('aria-posinset', '200');
    await expect(last).toBeInViewport();
    await expect(last).toHaveAttribute('aria-setsize', '200');
  });

  test('keeps every drill checked after Select all, down to the last', async ({
    chapter,
    page,
  }) => {
    await chapter.selectAll.check();
    await expect(chapter.trainSelectedButton).toHaveText('Train selected · 200');

    await page.keyboard.press('End');

    const last = chapter.drillRows.last();
    await expect(last).toHaveAttribute('aria-posinset', '200');
    await expect(last.getByRole('checkbox')).toBeChecked();
    await expect(chapter.selectAll).toHaveAccessibleName('Deselect all 200');
    await expect(chapter.trainSelectedButton).toHaveText('Train selected · 200');
  });

  test('walks the whole list with Tab, past the first screen', async ({ chapter, page }) => {
    await chapter.drillCheckbox(FIRST_DRILL).focus();

    // Each row has four stops: its checkbox, Train, Learn and ⋯.
    for (let stop = 0; stop < 4 * 40; stop += 1) await page.keyboard.press('Tab');

    const focused = chapter.drills.locator(':focus');
    await expect(focused).toHaveCount(1);
    await expect(focused).toBeInViewport();
    expect(await readPosition(chapter.drills.locator('li:has(:focus)'))).toBe(41);
  });

  test("locks the page while a row's start dropdown is open", async ({ chapter, home, page }) => {
    await chapter.drillTrainButton(FIRST_DRILL).click();
    await expect(home.startPopover).toBeVisible();
    // The lock lands a frame or two after the dropdown shows. A scroll before it would move the page.
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');

    await page.mouse.wheel(0, 5000);
    // A wheel scroll starts within a frame or two, so after two frames the page would have moved.
    const scrollY = await page.evaluate(async () => {
      for (let frame = 0; frame < 2; frame += 1) {
        await new Promise(requestAnimationFrame);
      }

      return window.scrollY;
    });
    expect(scrollY).toBe(0);
    await expect(home.startPopover).toBeVisible();

    // One side only, so the session holds the one drill once.
    await home.startPopover.getByRole('button', { name: 'White' }).click();
    await home.startPopover.getByRole('button', { name: 'Start' }).click();

    await expect(page).toHaveURL(/\/training$/);
    expect(await readSavedDrillCount(home, chapter)).toBe(1);
  });

  test('keeps the focused row, and its focus, while it scrolls away', async ({ chapter, page }) => {
    const train = chapter.drillTrainButton(FIRST_DRILL);
    await train.focus();

    await page.mouse.wheel(0, 5000);
    // Its neighbors leave the page, but the focused row stays, so Tab goes on from it.
    await expect(chapter.drills.locator('li[aria-posinset="2"]')).toHaveCount(0);
    await expect(chapter.drillRow(FIRST_DRILL)).toHaveCount(1);
    await expect(train).toBeFocused();
  });

  test('deletes a drill far down the list without jumping back to the top', async ({
    chapter,
    page,
  }) => {
    await page.keyboard.press('End');
    const last = chapter.drillRows.last();
    await expect(last).toHaveAttribute('aria-posinset', '200');
    const name = await readDrillName(last);

    await chapter.deleteDrill(name);

    await expect(chapter.metaLine).toContainText('199 drills');
    await expect(chapter.drillRow(name)).toHaveCount(0);
    await expect(chapter.drillRows.last()).toHaveAttribute('aria-posinset', '199');
    await expect(chapter.drillRows.last()).toBeInViewport();
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(5000);
  });
});
