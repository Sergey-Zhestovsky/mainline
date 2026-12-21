import { PGN, restoreBackup, type IBackupChapter } from '../support/seed';
import { expect, test } from '../support/test';

/** Five chapters with every side, numbered names and known dates. They hold 7 drills in all. */
const CHAPTERS: IBackupChapter[] = [
  { name: 'Line 2', side: 'white', pgn: PGN.oneLine, createdAt: '2026-01-02T10:00:00.000Z' },
  { name: 'Line 10', side: 'black', pgn: PGN.twoLines, createdAt: '2026-01-10T10:00:00.000Z' },
  {
    name: 'Sicilian Najdorf',
    side: 'black',
    pgn: PGN.oneLine,
    createdAt: '2026-01-05T10:00:00.000Z',
  },
  { name: 'Italian Game', side: 'white', pgn: PGN.oneLine, createdAt: '2026-01-03T10:00:00.000Z' },
  { name: 'Caro-Kann', side: 'both', pgn: PGN.twoLines, createdAt: '2026-01-04T10:00:00.000Z' },
];

const NEWEST_FIRST = ['Line 10', 'Sicilian Najdorf', 'Caro-Kann', 'Italian Game', 'Line 2'];

test.describe('Chapter list', () => {
  test.describe('with chapters of every side', () => {
    test.beforeEach(async ({ home }) => {
      await home.goto();
      await restoreBackup(home, { chapters: CHAPTERS });
    });

    test('lists every chapter, newest first, with the totals', async ({ home }) => {
      await expect(home.rowNames).toHaveText(NEWEST_FIRST);
      await expect(home.countLine).toHaveText('5 chapters · 7 drills');
      await expect(home.sortButton).toHaveText('Newest first');
      await expect(home.sideOption('All')).toHaveAttribute('aria-pressed', 'true');
    });

    test.describe('search', () => {
      test('matches part of a name, ignoring case and extra spaces', async ({ home }) => {
        await home.searchInput.fill('  LINE ');
        await expect(home.rowNames).toHaveText(['Line 10', 'Line 2']);

        await home.searchInput.fill('line    10');
        await expect(home.rowNames).toHaveText(['Line 10']);

        await home.searchInput.fill('kann');
        await expect(home.rowNames).toHaveText(['Caro-Kann']);
      });

      test('keeps the search in the URL without adding history steps', async ({ home, page }) => {
        await home.sideOption('White').click();
        await expect(page).toHaveURL(/side=white/);

        await home.searchInput.fill('lin');
        await home.searchInput.fill('line');
        await expect(page).toHaveURL(/q=line/);

        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
        await expect(home.rowNames).toHaveText(NEWEST_FIRST);
      });
    });

    test.describe('side filter', () => {
      test('shows only the chapters of the picked side', async ({ home }) => {
        await home.sideOption('White').click();
        await expect(home.rowNames).toHaveText(['Italian Game', 'Line 2']);

        await home.sideOption('Black').click();
        await expect(home.rowNames).toHaveText(['Line 10', 'Sicilian Najdorf']);

        await home.sideOption('Both').click();
        await expect(home.rowNames).toHaveText(['Caro-Kann']);

        await home.sideOption('All').click();
        await expect(home.rowNames).toHaveText(NEWEST_FIRST);
      });

      test('keeps the totals of all chapters while filtered', async ({ home }) => {
        await home.sideOption('Both').click();

        await expect(home.countLine).toHaveText('5 chapters · 7 drills');
      });
    });

    test.describe('sort', () => {
      test('sorts by name with numbers in order, and by date', async ({ home }) => {
        await home.sortBy('Name A–Z');
        await expect(home.rowNames).toHaveText([
          'Caro-Kann',
          'Italian Game',
          'Line 2',
          'Line 10',
          'Sicilian Najdorf',
        ]);

        await home.sortBy('Name Z–A');
        await expect(home.rowNames).toHaveText([
          'Sicilian Najdorf',
          'Line 10',
          'Line 2',
          'Italian Game',
          'Caro-Kann',
        ]);

        await home.sortBy('Oldest first');
        await expect(home.rowNames).toHaveText(NEWEST_FIRST.toReversed());

        await home.sortBy('Newest first');
        await expect(home.rowNames).toHaveText(NEWEST_FIRST);
      });

      test('names the picked sort on its button and checks it in the menu', async ({
        home,
        page,
      }) => {
        await home.sortBy('Oldest first');
        await expect(home.sortButton).toHaveText('Oldest first');

        await home.sortButton.click();
        await expect(
          page.getByRole('menuitem', { name: 'Oldest first' }).locator('svg'),
        ).toHaveCount(1);
        await expect(
          page.getByRole('menuitem', { name: 'Newest first' }).locator('svg'),
        ).toHaveCount(0);
      });
    });

    test.describe('URL', () => {
      test('keeps search, side and sort after a reload', async ({ home }) => {
        await home.searchInput.fill('line');
        await home.sideOption('Black').click();
        await home.sortBy('Name A–Z');

        await home.reload();

        await expect(home.searchInput).toHaveValue('line');
        await expect(home.sideOption('Black')).toHaveAttribute('aria-pressed', 'true');
        await expect(home.sortButton).toHaveText('Name A–Z');
        await expect(home.rowNames).toHaveText(['Line 10']);
      });

      test('steps through side and sort with Back and Forward', async ({ home, page }) => {
        await home.sideOption('Black').click();
        await home.sortBy('Name A–Z');
        await expect(home.rowNames).toHaveText(['Line 10', 'Sicilian Najdorf']);

        await page.goBack();
        await expect(home.sortButton).toHaveText('Newest first');
        await expect(home.sideOption('Black')).toHaveAttribute('aria-pressed', 'true');

        await page.goBack();
        await expect(home.rowNames).toHaveText(NEWEST_FIRST);

        await page.goForward();
        await page.goForward();
        await expect(home.sortButton).toHaveText('Name A–Z');
        await expect(home.rowNames).toHaveText(['Line 10', 'Sicilian Najdorf']);
      });

      test('opens a link with search params already filtered', async ({ home }) => {
        await home.goto('?side=black&sort=name-desc&q=i');

        await expect(home.sideOption('Black')).toHaveAttribute('aria-pressed', 'true');
        await expect(home.sortButton).toHaveText('Name Z–A');
        await expect(home.rowNames).toHaveText(['Sicilian Najdorf', 'Line 10']);
      });

      test('leaves default values out of the URL', async ({ home, page }) => {
        await home.sideOption('White').click();
        await home.sortBy('Oldest first');
        await expect(page).toHaveURL(/side=white.*sort=oldest|sort=oldest.*side=white/);

        await home.sideOption('All').click();
        await home.sortBy('Newest first');

        await expect(page).toHaveURL(/\/$/);
      });

      test('falls back to the defaults for unknown values', async ({ home }) => {
        await home.goto('?side=purple&sort=sideways');

        await expect(home.sideOption('All')).toHaveAttribute('aria-pressed', 'true');
        await expect(home.sortButton).toHaveText('Newest first');
        await expect(home.rowNames).toHaveText(NEWEST_FIRST);
      });
    });

    test.describe('no matching chapters', () => {
      test('says nothing matches a search, and hides Select all', async ({ home }) => {
        await home.searchInput.fill('Grünfeld');

        await expect(home.noMatches).toBeVisible();
        await expect(home.rowNames).toHaveCount(0);
        await expect(home.selectAll).toBeHidden();
      });

      test('says nothing matches a search within a side', async ({ home }) => {
        await home.sideOption('Both').click();
        await home.searchInput.fill('line');

        await expect(home.noMatches).toBeVisible();
      });

      test('clears search and side but keeps the sort', async ({ home, page }) => {
        await home.sortBy('Oldest first');
        await home.sideOption('Both').click();
        await home.searchInput.fill('line');

        await home.noMatches.getByRole('button', { name: 'Clear search' }).click();

        await expect(home.searchInput).toHaveValue('');
        await expect(home.sideOption('All')).toHaveAttribute('aria-pressed', 'true');
        await expect(home.sortButton).toHaveText('Oldest first');
        await expect(home.rowNames).toHaveText(NEWEST_FIRST.toReversed());
        await expect(page).toHaveURL(/\/\?sort=oldest$/);
      });
    });
  });

  test.describe('card view', () => {
    test.beforeEach(async ({ home }) => {
      await home.goto();
      await restoreBackup(home, { chapters: CHAPTERS });
    });

    test('lists the chapters as cards, and remembers the view after a reload', async ({ home }) => {
      await expect(home.viewOption('Table view')).toHaveAttribute('aria-pressed', 'true');

      await home.viewOption('Card view').click();

      await expect(home.rowNames).toHaveCount(0);
      await expect(home.cards).toHaveCount(CHAPTERS.length);
      const card = home.card('Sicilian Najdorf');
      await expect(card.getByRole('img', { name: 'Last position of the line' })).toBeVisible();
      await expect(card).toContainText('Black');
      await expect(card).toContainText('1 drill');
      await expect(card.getByRole('button', { name: 'Train Sicilian Najdorf' })).toBeVisible();

      await home.reload();

      await expect(home.viewOption('Card view')).toHaveAttribute('aria-pressed', 'true');
      await expect(home.cards).toHaveCount(CHAPTERS.length);
    });

    test('keeps the search, filter and selection when the view changes', async ({ home }) => {
      await home.searchInput.fill('line');
      await home.rowCheckbox('Line 10').check();

      await home.viewOption('Card view').click();

      await expect(home.cards.getByRole('link')).toHaveText(['Line 10', 'Line 2']);
      await expect(home.rowCheckbox('Line 10')).toBeChecked();
      await expect(home.trainSelectedButton).toHaveText('Train selected · 1');
    });
  });

  test.describe('with many chapters', () => {
    /** 200 one-line chapters, numbered so name order is easy to check. */
    const MANY: IBackupChapter[] = Array.from({ length: 200 }, (_, index) => ({
      name: `Chapter ${String(index + 1).padStart(3, '0')}`,
      side: 'white',
      pgn: PGN.oneLine,
    }));

    test.beforeEach(async ({ home }) => {
      await home.goto();
      await restoreBackup(home, { chapters: MANY });
      await home.sortBy('Name A–Z');
    });

    test('renders only the table rows near the screen, and the rest on scroll', async ({
      home,
      page,
    }) => {
      await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '201');
      await expect(home.rowNames.first()).toHaveText('Chapter 001');
      expect(await home.rowNames.count()).toBeLessThan(60);

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

      await expect(home.rowNames.last()).toHaveText('Chapter 200');
      await expect(home.rowNames.first()).not.toHaveText('Chapter 001');
    });

    test('renders only the cards near the screen, and the rest on scroll', async ({
      home,
      page,
    }) => {
      await home.viewOption('Card view').click();

      await expect(home.cards.first()).toHaveAttribute('aria-posinset', '1');
      await expect(home.cards.first()).toHaveAttribute('aria-setsize', '200');
      expect(await home.cards.count()).toBeLessThan(40);

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

      await expect(home.cards.last()).toHaveAttribute('aria-posinset', '200');
      await expect(home.card('Chapter 200')).toBeVisible();
    });
  });

  test.describe('with chapters of one side', () => {
    test('says nothing matches a side with no chapters', async ({ home }) => {
      await home.goto();
      await restoreBackup(home, {
        chapters: [{ name: 'Only white', side: 'white', pgn: PGN.oneLine }],
      });

      await home.sideOption('Black').click();

      await expect(home.noMatches).toBeVisible();
      await expect(home.countLine).toHaveText('1 chapter · 1 drill');
    });
  });
});
