import type { ChapterPage } from '../support/chapter-page';
import type { HomePage } from '../support/home-page';
import { DEFAULT_SETTINGS, PGN, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';
import type { TrainingPage } from '../support/training-page';

/** A two-move line for White, with the author's comment on Black's answer. */
const WHITE_LINE = '1. e4 e5 {Black answers in kind.} 2. Nf3 *';

/** Opens a chapter and trains all of it, picking the order when the app asks. */
const trainChapter = async (
  home: HomePage,
  chapter: ChapterPage,
  training: TrainingPage,
  name: string,
) => {
  await chapter.open(name);
  await chapter.trainChapterButton.click();

  const start = home.startPopover.getByRole('button', { name: 'Start' });
  await expect(start.or(training.board)).toBeVisible();
  if (await start.isVisible()) await start.click();

  await expect(training.board).toBeVisible();
};

test.describe('Train a drill', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
    await restoreBackup(home, {
      chapters: [
        { name: 'White line', side: 'white', pgn: WHITE_LINE },
        { name: 'Black line', side: 'black', pgn: PGN.oneLine },
        { name: 'Two openings', side: 'white', pgn: PGN.repeatedMove },
      ],
      settings: { replyDelayMs: 0 },
    });
  });

  test.describe('playing', () => {
    test('plays a line by dragging, with the reply after the delay', async ({
      chapter,
      home,
      training,
    }) => {
      await restoreBackup(home, {
        chapters: [{ name: 'White line', side: 'white', pgn: WHITE_LINE }],
        settings: { replyDelayMs: DEFAULT_SETTINGS.replyDelayMs },
      });
      await trainChapter(home, chapter, training, 'White line');
      await training.waitForYourMove();
      await expect(training.drillCounter).toHaveText('Drill 1 of 1');
      await expect(training.progress).toHaveAttribute('aria-valuenow', '0');

      await training.dragMove('e2', 'e4');

      // The app waits before it answers, so the user first sees their own move confirmed.
      await expect(training.status).toContainText('Correct');
      await expect(training.playedMoves).toHaveText(['e4']);
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
      await training.waitForYourMove();

      await training.dragMove('g1', 'f3');

      await expect(training.status).toContainText('Session complete');
      await expect(training.status).toContainText('All 1 drill done.');
      await expect(training.playedMoves).toHaveText(['e4', 'e5', 'Nf3']);
      await expect(training.progress).toHaveAttribute('aria-valuenow', '1');
      await expect(training.finishButton).toBeVisible();
    });

    test('plays a line by clicking squares', async ({ chapter, home, training }) => {
      await trainChapter(home, chapter, training, 'White line');
      await training.waitForYourMove();

      await training.clickMove('e2', 'e4');
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
      await training.waitForYourMove();
      await training.clickMove('g1', 'f3');

      await expect(training.status).toContainText('Session complete');
      await expect(training.playedMoves).toHaveText(['e4', 'e5', 'Nf3']);
    });

    test('turns the board for Black and lets the app move first', async ({
      chapter,
      home,
      training,
    }) => {
      await trainChapter(home, chapter, training, 'Black line');

      await expect(training.board.locator('.cg-wrap')).toHaveClass(/orientation-black/);
      await expect(training.playedMoves).toHaveText(['e4']);
      await training.waitForYourMove();

      await training.dragMove('e7', 'e5');

      await expect(training.status).toContainText('Session complete');
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
    });

    test('goes on to the next drill and counts the one done', async ({
      chapter,
      home,
      training,
    }) => {
      await trainChapter(home, chapter, training, 'Two openings');
      await expect(training.drillCounter).toHaveText('Drill 1 of 2');
      await training.waitForYourMove();

      await training.dragMove('e2', 'e4');
      await expect(training.status).toContainText('Drill complete');
      await expect(training.status).toContainText('1 drill left in this session.');
      await expect(training.progress).toHaveAttribute('aria-valuenow', '1');
      await training.nextDrillButton.click();

      await expect(training.drillCounter).toHaveText('Drill 2 of 2');
      await expect(training.playedMoves).toHaveCount(0);
      await training.waitForYourMove();

      await training.dragMove('d2', 'd4');
      await expect(training.status).toContainText('Session complete');
      await expect(training.progress).toHaveAttribute('aria-valuenow', '2');
    });

    test('names the piece first, then the move, and accepts the hinted move', async ({
      chapter,
      home,
      training,
    }) => {
      await trainChapter(home, chapter, training, 'White line');
      await training.waitForYourMove();

      await training.hintButton.click();
      await expect(training.status).toContainText('Move the pawn on e2.');
      await expect(training.markedSquares('hint')).toHaveCount(1);
      await training.hintButton.click();
      await expect(training.status).toContainText('Play e4.');

      await training.dragMove('e2', 'e4');

      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
    });

    test("shows the author's comment on the app's move", async ({ chapter, home, training }) => {
      await trainChapter(home, chapter, training, 'White line');
      await training.waitForYourMove();
      await expect(training.panel.getByText('Black answers in kind.')).toBeHidden();

      await training.dragMove('e2', 'e4');

      await expect(training.panel.getByText('Black answers in kind.')).toBeVisible();
      await expect(training.panel.getByText('Black · 1...e5')).toBeVisible();
    });
  });

  test.describe('wrong and refused moves', () => {
    test('marks a wrong move and takes it back on Retry', async ({ chapter, home, training }) => {
      await trainChapter(home, chapter, training, 'White line');
      await training.waitForYourMove();

      await training.dragMove('d2', 'd4');

      await expect(training.status).toContainText('Wrong move');
      await expect(training.status).toContainText('1.d4 is not in this line.');
      await expect(training.progress).toHaveAttribute('aria-valuenow', '0');
      await expect(training.playedMoves).toHaveCount(0);
      await training.retryButton.click();

      await training.waitForYourMove();
      await training.dragMove('e2', 'e4');
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
    });

    test('takes a wrong move back on a click on the board', async ({ chapter, home, training }) => {
      await trainChapter(home, chapter, training, 'White line');
      await training.waitForYourMove();
      await training.dragMove('d2', 'd4');
      await expect(training.status).toContainText('Wrong move');

      await training.clickSquare('h5');

      await training.waitForYourMove();
      await expect(training.retryButton).toBeHidden();
    });

    test('keeps a wrong move made by clicking squares until the next click', async ({
      chapter,
      home,
      page,
      training,
    }) => {
      await trainChapter(home, chapter, training, 'White line');
      await training.waitForYourMove();
      await training.clickSquare('d2');

      // The move lands on the press. A user's click is still down when the page shows it, and
      // the click that ends that press must not undo it.
      await training.pressSquare('d4');
      await expect(training.status).toContainText('Wrong move');
      await page.mouse.up();

      await expect(training.status).toContainText('Wrong move');
      await expect(training.retryButton).toBeVisible();

      await training.clickSquare('h5');
      await training.waitForYourMove();
    });

    test('puts back a piece dragged to a square it cannot reach', async ({
      chapter,
      home,
      training,
    }) => {
      await trainChapter(home, chapter, training, 'White line');
      await training.waitForYourMove();

      await training.dragMove('g1', 'g3');

      await expect(training.status).toContainText('Your move');
      await expect(training.retryButton).toBeHidden();
      await expect(training.playedMoves).toHaveCount(0);

      // The board still plays: the right move goes through.
      await training.dragMove('e2', 'e4');
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
    });

    test("doesn't let the user move the app's pieces", async ({ chapter, home, training }) => {
      await trainChapter(home, chapter, training, 'White line');
      await training.waitForYourMove();

      await training.dragMove('e7', 'e5');

      await expect(training.status).toContainText('Your move');
      await expect(training.status).toContainText('White to play.');
      await expect(training.playedMoves).toHaveCount(0);

      await training.dragMove('e2', 'e4');
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
    });
  });
});
