import type { Page } from '@playwright/test';

import { clearFaults, fillStorage } from '../support/faults';
import { patchRawRow, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';
import { TrainingPage } from '../support/training-page';

/** A two-move line for White. */
const WHITE_LINE = '1. e4 e5 2. Nf3 *';

/**
 * Starts recording whether the header ever shows Resume session outside Training. A mutation
 * observer sees a button that is on screen for a single frame, which a polling assertion misses.
 * The page must stay loaded: a reload drops the observer.
 */
const watchResumeOutsideTraining = async (page: Page) => {
  await page.evaluate(() => {
    const check = () => {
      if (window.location.pathname === '/training') return;

      const isShown = [...document.querySelectorAll('header a, header button')].some((element) => {
        return element.textContent?.trim() === 'Resume session';
      });

      if (isShown) document.body.dataset.sawResume = 'true';
    };

    new MutationObserver(check).observe(document.body, { childList: true, subtree: true });
  });
};

/** Reads whether the header showed Resume session outside Training since the watch started. */
const readSawResume = (page: Page) =>
  page.evaluate(() => document.body.dataset.sawResume === 'true');

test.describe('Training session', () => {
  test.beforeEach(async ({ chapter, home, page, training }) => {
    await home.goto();
    await restoreBackup(home, {
      chapters: [{ name: 'White line', side: 'white', pgn: WHITE_LINE }],
      settings: { replyDelayMs: 0 },
    });
    await chapter.open('White line');
    await chapter.trainChapterButton.click();
    await expect(page).toHaveURL(/\/training$/);
    await training.waitForYourMove();
  });

  test.describe('resuming and leaving', () => {
    test('resumes at the same move after a reload', async ({ page, training }) => {
      await training.dragMove('e2', 'e4');
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
      await training.waitForYourMove();

      await page.reload();

      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
      await training.waitForYourMove();
      await training.dragMove('g1', 'f3');
      await expect(training.status).toContainText('Session complete');
    });

    test('resumes from Home through the header', async ({ home, training }) => {
      await training.dragMove('e2', 'e4');
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
      await home.goHome();

      await home.resumeButton.click();

      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
      await training.waitForYourMove();
    });

    test('goes back to the chapter on Finish, with nothing left to resume', async ({
      chapter,
      home,
      page,
      training,
    }) => {
      await training.dragMove('e2', 'e4');
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
      await training.dragMove('g1', 'f3');
      await watchResumeOutsideTraining(page);

      await training.finishButton.click();

      await expect(page).toHaveURL(/\/chapters\//);
      await expect(chapter.heading).toHaveText('White line');
      await expect(home.resumeButton).toBeHidden();
      expect(await readSawResume(page)).toBe(false);
    });

    test('goes back to the chapter on End session, never offering to resume it', async ({
      chapter,
      home,
      page,
      training,
    }) => {
      await training.dragMove('e2', 'e4');
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
      await watchResumeOutsideTraining(page);

      await training.endSession();

      await expect(page).toHaveURL(/\/chapters\//);
      await expect(chapter.heading).toHaveText('White line');
      await expect(home.resumeButton).toBeHidden();
      expect(await readSawResume(page)).toBe(false);
    });

    test('keeps training when End session is called off', async ({ training }) => {
      await training.dragMove('e2', 'e4');
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);

      await training.endButton.click();
      await expect(training.endDialog).toContainText('0 of 1 drills done');
      await training.endDialog.getByRole('button', { name: 'Keep training' }).click();

      await expect(training.endDialog).toBeHidden();
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
      await training.dragMove('g1', 'f3');
      await expect(training.status).toContainText('Session complete');
    });
  });

  test.describe('when there is nothing to play', () => {
    test('sends Training back Home once the session has ended', async ({
      home,
      page,
      training,
    }) => {
      await training.endSession();
      await expect(page).not.toHaveURL(/\/training$/);

      await page.goto('/training');

      await expect(home.heading).toBeVisible();
      await expect(page).toHaveURL(/\/$/);
      await expect(training.board).toBeHidden();
    });

    test('drops a corrupt saved session and sends Training back Home', async ({
      home,
      page,
      training,
    }) => {
      await home.goHome();
      await expect(home.resumeButton).toBeVisible();
      await patchRawRow(page, 'session', 'current', { tasks: 'not a list' });

      await page.goto('/training');

      await expect(home.heading).toBeVisible();
      await expect(home.toast('Corrupt data')).toBeVisible();
      await expect(home.resumeButton).toBeHidden();
      await expect(training.board).toBeHidden();
    });
  });

  test.describe('when saving fails', () => {
    test('says once that storage is full, plays on, and saves again once there is room', async ({
      home,
      page,
      training,
    }) => {
      await fillStorage(page, 'session');

      // The user move and the app's reply both fail to save.
      await training.dragMove('e2', 'e4');
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);

      const toast = home.toast('Storage is full');
      await expect(toast).toContainText('Export a backup and delete chapters you no longer need.');
      await expect(home.toastsOfTone('error')).toHaveCount(1);

      await clearFaults(page);
      await training.dragMove('g1', 'f3');
      await expect(training.status).toContainText('Session complete');

      await page.reload();
      await expect(training.playedMoves).toHaveText(['e4', 'e5', 'Nf3']);
      await expect(training.status).toContainText('Session complete');
    });

    test('stops a stale tab once another tab played on', async ({ page, training }) => {
      const otherPage = await page.context().newPage();
      const other = new TrainingPage(otherPage);
      await otherPage.goto('/training');
      await other.waitForYourMove();

      // This tab plays first, so the other tab's copy is now out of date.
      await training.dragMove('e2', 'e4');
      await expect(training.playedMoves).toHaveText(['e4', 'e5']);
      await other.dragMove('e2', 'e4');

      await expect(other.takenOver).toBeVisible();
      await otherPage.getByRole('button', { name: 'Reload' }).click();
      await expect(other.playedMoves).toHaveText(['e4', 'e5']);
      await other.waitForYourMove();
    });
  });
});
