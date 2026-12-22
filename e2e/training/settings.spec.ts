import type { Page } from '@playwright/test';

import type { ChapterPage } from '../support/chapter-page';
import type { HomePage } from '../support/home-page';
import { type IBackupSettings, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';
import type { TrainingPage } from '../support/training-page';

/** A two-move line for White, with the author's comment on Black's answer. */
const WHITE_LINE = '1. e4 e5 {Black answers in kind.} 2. Nf3 *';

/**
 * Starts recording whether a piece ever slides. chessground marks a sliding piece with the anim
 * class for the few frames it moves, so a polling assertion could miss it.
 */
const watchSlides = async (page: Page) => {
  await page.evaluate(() => {
    new MutationObserver((records) => {
      for (const record of records) {
        const target = record.target as Element;

        if (target.tagName === 'PIECE' && target.classList.contains('anim')) {
          document.body.dataset.sawSlide = 'true';
        }
      }
    }).observe(document.querySelector('cg-board')!, {
      attributes: true,
      attributeFilter: ['class'],
      subtree: true,
    });
  });
};

/** Reads whether a piece slid since the watch started. */
const readSawSlide = (page: Page) => page.evaluate(() => document.body.dataset.sawSlide === 'true');

/**
 * Records the file name of every sound the page starts, in the order it starts them. Each decoded
 * sound is named after the file it was fetched from. The sound still plays, so a missing or broken
 * file would still fail.
 */
const recordSounds = async (page: Page) => {
  await page.addInitScript(() => {
    const played: string[] = [];
    const names = new WeakMap<object, string>();
    Object.assign(window, { playedSounds: played });

    const fetchFile = window.fetch;

    window.fetch = async (...args: Parameters<typeof fetch>) => {
      const response = await fetchFile(...args);
      const url = args[0] instanceof Request ? args[0].url : String(args[0]);
      if (!url.includes('/sounds/')) return response;

      const readData = response.arrayBuffer.bind(response);

      response.arrayBuffer = async () => {
        const data = await readData();
        names.set(data, url.split('/').pop() ?? '');
        return data;
      };

      return response;
    };

    const decode = AudioContext.prototype.decodeAudioData;

    AudioContext.prototype.decodeAudioData = async function (data: ArrayBuffer) {
      const name = names.get(data);
      const buffer = await decode.call(this, data);
      if (name) names.set(buffer, name);
      return buffer;
    };

    const start = AudioBufferSourceNode.prototype.start;

    AudioBufferSourceNode.prototype.start = function (...args: Parameters<typeof start>) {
      played.push((this.buffer && names.get(this.buffer)) ?? 'unknown');
      start.apply(this, args);
    };
  });
};

/** Reads the sounds the page started so far. */
const readSounds = (page: Page) => {
  return page.evaluate(() => (window as unknown as { playedSounds: string[] }).playedSounds);
};

test.describe('Settings on the board', () => {
  /** Saves the chapter with these settings and opens a session on it. */
  const startWith = async (
    home: HomePage,
    chapter: ChapterPage,
    training: TrainingPage,
    settings: Partial<IBackupSettings>,
  ) => {
    await home.goto();
    await restoreBackup(home, {
      chapters: [{ name: 'White line', side: 'white', pgn: WHITE_LINE }],
      settings: { replyDelayMs: 0, ...settings },
    });
    await chapter.open('White line');
    await chapter.trainChapterButton.click();
    await expect(training.board).toBeVisible();
  };

  test('shows legal-move dots, and none once Move hints is turned off', async ({
    chapter,
    home,
    page,
    training,
  }) => {
    await startWith(home, chapter, training, {});
    await training.waitForYourMove();

    await training.clickSquare('e2');
    await expect(training.markedSquares('move-dest')).toHaveCount(2);
    // An empty square drops the piece again.
    await training.clickSquare('h5');
    await expect(training.markedSquares('selected')).toHaveCount(0);

    await home.openSettings();
    await home.settingsPopover.getByRole('switch', { name: 'Move hints' }).click();
    await page.keyboard.press('Escape');
    await expect(home.settingsPopover).toBeHidden();

    await training.clickSquare('e2');
    await expect(training.markedSquares('selected')).toHaveCount(1);
    await expect(training.markedSquares('move-dest')).toHaveCount(0);

    // The move itself still works without the dots.
    await training.clickSquare('e4');
    await expect(training.playedMoves).toHaveText(['e4', 'e5']);
  });

  test("hides the author's comments when they are turned off", async ({
    chapter,
    home,
    training,
  }) => {
    await startWith(home, chapter, training, { comments: false });
    await training.waitForYourMove();

    await training.dragMove('e2', 'e4');

    await expect(training.playedMoves).toHaveText(['e4', 'e5']);
    await expect(training.panel.getByText('Black answers in kind.')).toBeHidden();
  });

  test("slides the app's move at normal speed", async ({ chapter, home, page, training }) => {
    await startWith(home, chapter, training, { animation: 'normal' });
    await training.waitForYourMove();
    await watchSlides(page);

    await training.dragMove('e2', 'e4');

    await expect(training.playedMoves).toHaveText(['e4', 'e5']);
    await expect.poll(() => readSawSlide(page)).toBe(true);
  });

  test('moves pieces without sliding when animation is off', async ({
    chapter,
    home,
    page,
    training,
  }) => {
    await startWith(home, chapter, training, { animation: 'off' });
    await training.waitForYourMove();
    await watchSlides(page);

    await training.dragMove('e2', 'e4');

    await expect(training.playedMoves).toHaveText(['e4', 'e5']);
    await training.waitForYourMove();
    expect(await readSawSlide(page)).toBe(false);
  });

  test('plays the start sound, then each move followed by whether it was right', async ({
    chapter,
    home,
    page,
    training,
  }) => {
    await recordSounds(page);
    await startWith(home, chapter, training, { sound: true });
    await training.waitForYourMove();
    await expect.poll(() => readSounds(page)).toEqual(['session-start.mp3']);

    await training.dragMove('e2', 'e4');
    await expect(training.playedMoves).toHaveText(['e4', 'e5']);
    // The app answers at once, so its move may sound before the user's move is marked correct.
    await expect
      .poll(async () => (await readSounds(page)).toSorted())
      .toEqual(['move-correct.mp3', 'move-opponent.mp3', 'move-self.mp3', 'session-start.mp3']);
    const afterFirstMove = await readSounds(page);
    expect(afterFirstMove.indexOf('move-correct.mp3')).toBeGreaterThan(
      afterFirstMove.indexOf('move-self.mp3'),
    );

    await training.dragMove('g1', 'f3');
    await expect(training.status).toContainText('Session complete');
    await expect
      .poll(async () => (await readSounds(page)).slice(4))
      .toEqual(['move-self.mp3', 'result-good.mp3']);

    for (const file of [
      'session-start',
      'move-self',
      'move-correct',
      'move-opponent',
      'result-good',
    ]) {
      const response = await page.request.get(`/sounds/${file}.mp3`);
      expect(response.ok(), file).toBe(true);
    }
  });

  test('follows a wrong move with the incorrect sound, and plays nothing once Sounds is off', async ({
    chapter,
    home,
    page,
    training,
  }) => {
    await recordSounds(page);
    await startWith(home, chapter, training, { sound: true });
    await training.waitForYourMove();

    await training.dragMove('d2', 'd4');
    await expect(training.status).toContainText('Wrong move');
    await expect
      .poll(() => readSounds(page))
      .toEqual(['session-start.mp3', 'move-self.mp3', 'move-incorrect.mp3']);
    const response = await page.request.get('/sounds/move-incorrect.mp3');
    expect(response.ok()).toBe(true);
    await training.retryButton.click();
    await training.waitForYourMove();

    await home.openSettings();
    await home.settingsPopover.getByRole('switch', { name: 'Sounds' }).click();
    await page.keyboard.press('Escape');
    await expect(home.settingsPopover).toBeHidden();

    await training.dragMove('e2', 'e4');
    await expect(training.playedMoves).toHaveText(['e4', 'e5']);
    await training.waitForYourMove();
    expect(await readSounds(page)).toEqual([
      'session-start.mp3',
      'move-self.mp3',
      'move-incorrect.mp3',
    ]);
  });
});
