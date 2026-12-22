import type { ChapterPage } from '../support/chapter-page';
import type { HomePage } from '../support/home-page';
import { PGN, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';
import type { TrainingPage } from '../support/training-page';

/** A two-move line for White. */
const WHITE_LINE = '1. e4 e5 2. Nf3 *';

/** Opens a chapter and starts a session on it with one of its header buttons. */
const startChapter = async (
  home: HomePage,
  chapter: ChapterPage,
  training: TrainingPage,
  name: string,
  type: 'Learn' | 'Train',
) => {
  await chapter.open(name);
  await (type === 'Learn' ? chapter.learnChapterButton : chapter.trainChapterButton).click();

  const start = home.startPopover.getByRole('button', { name: 'Start' });
  await expect(start.or(training.board)).toBeVisible();
  if (await start.isVisible()) await start.click();

  await expect(training.board).toBeVisible();
};

/** Plays the White line once from its start, waiting for each reply. */
const playWhiteLine = async (training: TrainingPage) => {
  await training.dragMove('e2', 'e4');
  await expect(training.playedMoves).toHaveText(['e4', 'e5']);
  await training.dragMove('g1', 'f3');
  await expect(training.playedMoves).toHaveText(['e4', 'e5', 'Nf3']);
};

test.describe('Learn a drill', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
    await restoreBackup(home, {
      chapters: [
        { name: 'White line', side: 'white', pgn: WHITE_LINE },
        { name: 'Two openings', side: 'white', pgn: PGN.repeatedMove },
      ],
      settings: { replyDelayMs: 0 },
    });
  });

  test('shows the line with arrows, then practices it three times', async ({
    chapter,
    home,
    training,
  }) => {
    await startChapter(home, chapter, training, 'White line', 'Learn');

    await expect(training.status).toContainText('Learning step');
    await expect(training.board.locator('.cg-shapes line')).toHaveCount(1);
    await expect(training.hintButton).toBeHidden();
    await playWhiteLine(training);
    await expect(training.status).toContainText('Learning step done');
    await expect(training.startPracticeButton).toHaveText('Start practice');

    await training.startPracticeButton.click();
    await expect(training.board.locator('.cg-shapes line')).toHaveCount(0);
    await playWhiteLine(training);
    await expect(training.status).toContainText('Practice 1 of 3 done');
    await expect(training.progress).toHaveAttribute('aria-valuenow', '0');
    await expect(training.startPracticeButton).toHaveText('Practice again');

    await training.startPracticeButton.click();
    await playWhiteLine(training);
    await expect(training.status).toContainText('Practice 2 of 3 done');
    await expect(training.startPracticeButton).toHaveText('Final practice');

    await training.startPracticeButton.click();
    await playWhiteLine(training);
    await expect(training.status).toContainText('Session complete');
    await expect(training.progress).toHaveAttribute('aria-valuenow', '1');
    await expect(training.finishButton).toBeVisible();
  });

  test('goes back to the learning step on Show again', async ({ chapter, home, training }) => {
    await startChapter(home, chapter, training, 'White line', 'Learn');
    await playWhiteLine(training);
    await training.startPracticeButton.click();
    await expect(training.showAgainButton).toBeVisible();

    await training.showAgainButton.click();

    await expect(training.status).toContainText('Learning step');
    await expect(training.board.locator('.cg-shapes line')).toHaveCount(1);
    await expect(training.playedMoves).toHaveCount(0);
  });

  test('keeps the board after Skip on the last drill, with only Finish session left', async ({
    chapter,
    home,
    page,
    training,
  }) => {
    await startChapter(home, chapter, training, 'White line', 'Learn');
    await playWhiteLine(training);
    await training.startPracticeButton.click();
    await training.dragMove('e2', 'e4');
    await expect(training.playedMoves).toHaveText(['e4', 'e5']);

    await training.skipButton.click();

    await expect(training.status).toContainText('Session complete');
    await expect(training.board).toBeVisible();
    await expect(training.board.locator('cg-board')).toBeVisible();
    await expect(training.progress).toHaveAttribute('aria-valuenow', '1');
    await expect(training.finishButton).toBeVisible();

    for (const button of [training.skipButton, training.showAgainButton, training.hintButton]) {
      await expect(button).toBeHidden();
    }

    // The board is locked: a move the line would accept goes nowhere.
    await training.dragMove('g1', 'f3');
    await expect(training.playedMoves).toHaveText(['e4', 'e5']);
    await expect(training.status).toContainText('Session complete');

    await training.finishButton.click();
    await expect(page).not.toHaveURL(/\/training$/);
  });

  test('offers no Learn while several lines are still possible', async ({
    chapter,
    home,
    training,
  }) => {
    await chapter.open('Two openings');
    await chapter.trainChapterButton.click();
    // Shuffled play groups the lines that share a start, so both are possible at the first move.
    await home.startPopover.getByRole('button', { name: 'Shuffled' }).click();
    await home.startPopover.getByRole('button', { name: 'Start' }).click();
    await training.waitForYourMove();

    // Hint shows the panel's actions are there; Learn needs a single line.
    await expect(training.hintButton).toBeVisible();
    await expect(training.learnButton).toBeHidden();
  });

  test('switches a training drill with one line to Learn', async ({ chapter, home, training }) => {
    await startChapter(home, chapter, training, 'White line', 'Train');
    await training.waitForYourMove();

    await training.learnButton.click();

    await expect(training.status).toContainText('Learning step');
    await expect(training.board.locator('.cg-shapes line')).toHaveCount(1);
  });
});
