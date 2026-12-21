import { formatAddedDate, PGN, readPgnFixture, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';

test.describe('Open a chapter and go back', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
    await restoreBackup(home, {
      chapters: [
        { name: 'Italian Game', side: 'white', pgn: readPgnFixture('prd-example') },
        { name: 'Scandinavian', side: 'black', pgn: PGN.oneLine },
      ],
    });
  });

  test("opens from the chapter's name on Home, with its name, drills and date", async ({
    chapter,
    page,
  }) => {
    await chapter.open('Italian Game');

    await expect(page).toHaveURL(/\/chapters\/[\w-]+$/);
    await expect(chapter.metaLine).toHaveText(`3 drills · Added ${formatAddedDate(new Date())}`);
    await expect(chapter.drillRows).toHaveCount(3);
  });

  test("goes back to Home's search, side filter and sort with the back link", async ({
    chapter,
    home,
  }) => {
    await home.goto('?side=white&sort=name-asc&q=ital');
    await chapter.open('Italian Game');

    await chapter.backLink.click();

    await expect(home.searchInput).toHaveValue('ital');
    await expect(home.sideOption('White')).toHaveAttribute('aria-pressed', 'true');
    await expect(home.sortButton).toHaveText('Name A–Z');
    await expect(home.rowNames).toHaveText(['Italian Game']);
  });

  test("goes back to Home's search with the browser's Back", async ({ chapter, home, page }) => {
    await home.goto('?q=scan');
    await chapter.open('Scandinavian');

    await page.goBack();

    await expect(home.searchInput).toHaveValue('scan');
    await expect(home.rowNames).toHaveText(['Scandinavian']);
  });

  test('stays on the chapter after a reload', async ({ chapter }) => {
    await chapter.open('Italian Game');

    await chapter.reload();

    await expect(chapter.heading).toHaveText('Italian Game');
    await expect(chapter.drillRows).toHaveCount(3);
  });

  test('opens from its address in a new tab, and then goes back to the full chapter list', async ({
    chapter,
    context,
    home,
    page,
  }) => {
    await home.goto('?q=ital');
    await chapter.open('Italian Game');

    // As a bookmark or a pasted link does: a new tab knows nothing of the search on Home.
    const tab = await context.newPage();
    await tab.goto(page.url());
    await expect(tab.getByRole('heading', { level: 1 })).toHaveText('Italian Game');
    await tab.getByRole('link', { name: 'Chapters', exact: true }).click();

    await expect(tab).toHaveURL(/\/$/);
    await expect(tab.getByRole('rowheader')).toHaveCount(2);
  });

  test('shows the page-not-found page for a chapter that does not exist', async ({
    chapter,
    home,
    page,
  }) => {
    await page.goto('/chapters/no-such-chapter');

    await expect(chapter.notFoundHeading).toBeVisible();
    await page.getByRole('button', { name: 'Go to Chapters' }).click();
    await expect(home.heading).toBeVisible();
  });

  test('shows the page-not-found page once the chapter is deleted in another tab', async ({
    chapter,
    context,
    page,
  }) => {
    await chapter.open('Scandinavian');
    const other = await context.newPage();
    await other.goto(page.url());

    await other.getByRole('button', { name: 'More chapter actions' }).click();
    await other.getByRole('menuitem', { name: 'Delete chapter…' }).click();
    await other.getByRole('button', { name: 'Delete chapter' }).click();
    await expect(other).toHaveURL(/\/$/);

    await expect(chapter.notFoundHeading).toBeVisible();
  });
});
