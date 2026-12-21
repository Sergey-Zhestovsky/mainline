import { fillStorage } from '../support/faults';
import { PGN, putRawRow, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';

test.describe('Storage and data integrity', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
  });

  test('leaves out a chapter that cannot be read, lists the rest, and says so', async ({
    home,
    page,
  }) => {
    await restoreBackup(home, {
      chapters: [
        {
          name: 'Readable one',
          side: 'white',
          pgn: PGN.oneLine,
          createdAt: '2026-01-01T10:00:00.000Z',
        },
        {
          name: 'Readable two',
          side: 'black',
          pgn: PGN.otherLine,
          createdAt: '2026-01-02T10:00:00.000Z',
        },
      ],
    });

    // A row with no side, as left by a bug or a hand edit.
    await putRawRow(page, 'chapters', {
      id: 'corrupt-row',
      name: 'Broken chapter',
      nameKey: 'broken chapter',
      pgn: PGN.oneLine,
      drillCount: 1,
      lineKeys: [],
      preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    await home.reload();

    await expect(home.rowNames).toHaveText(['Readable two', 'Readable one']);
    await expect(home.countLine).toHaveText('2 chapters · 2 drills');

    const toast = home.toast('Corrupt data');
    await expect(toast).toContainText('One chapter could not be read.');
    await expect(home.toastsOfTone('error')).toHaveCount(1);
  });

  test('discards a saved session that cannot be read, and says so', async ({ home, page }) => {
    await putRawRow(page, 'session', { id: 'current', v: 999 });

    await home.reload();

    const toast = home.toast('Corrupt data');
    await expect(toast).toContainText('Your saved session could not be restored.');
    await expect(home.toastsOfTone('warning')).toBeVisible();
    await expect(home.resumeButton).toBeHidden();
  });

  test('keeps a setting as it was when storage is full', async ({ home, page }) => {
    await home.openSettings();
    const sounds = home.settingsPopover.getByRole('switch', { name: 'Sounds' });
    await expect(sounds).toBeChecked();
    await fillStorage(page, 'meta');

    await sounds.click();

    await expect(home.toastsOfTone('error')).toBeVisible();
    await expect(sounds).toBeChecked();
  });
});
