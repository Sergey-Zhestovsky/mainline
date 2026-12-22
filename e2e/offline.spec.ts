import { importChapter } from './support/seed';
import { expect, test } from './support/test';

/** A one-drill line for White, so Train starts at once with nothing to pick. */
const WHITE_LINE = '1. e4 e5 2. Nf3 *';

test.describe('Offline', () => {
  // Every other test blocks the service worker. This one is about it.
  test.use({ serviceWorkers: 'allow' });

  test('works with no network once the app has loaded', async ({
    chapter,
    context,
    home,
    page,
    training,
  }) => {
    await home.goto();
    await importChapter(home, { pgn: WHITE_LINE, name: 'Online line', side: 'White' });

    // The service worker takes over the page only after it has cached every file.
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await context.setOffline(true);

    // The page starts its PGN worker as it loads. If the worker can't load, the app parses on the
    // page and imports still work, so check that the worker itself runs from the cache.
    const pgnWorker = page.waitForEvent('worker');
    await home.reload();
    await expect(home.row('Online line')).toBeVisible();
    // Code runs in a worker only once its script has loaded.
    expect(await (await pgnWorker).evaluate(() => self.location.pathname)).toMatch(
      /\/assets\/pgn\.worker-/,
    );

    await importChapter(home, { pgn: WHITE_LINE, name: 'Offline line', side: 'White' });

    // A reload on a deep link gets the app from the cache too.
    await chapter.open('Offline line');
    await page.reload();
    await expect(chapter.heading).toHaveText('Offline line');

    await chapter.trainChapterButton.click();
    await expect(training.board).toBeVisible();
    await training.waitForYourMove();
    await training.dragMove('e2', 'e4');
    await expect(training.playedMoves).toHaveText(['e4', 'e5']);
    await training.waitForYourMove();
    await training.dragMove('g1', 'f3');
    await expect(training.status).toContainText('Session complete');
  });
});
