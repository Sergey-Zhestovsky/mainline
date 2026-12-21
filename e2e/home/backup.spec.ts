import fs from 'node:fs';

import { failPgnWorker, clearFaults, failIdb, fillStorage } from '../support/faults';
import type { HomePage } from '../support/home-page';
import {
  PGN,
  buildBackup,
  chooseBackupFile,
  formatAddedDate,
  putRawRow,
  readBackupFixture,
  restoreBackup,
  type IBackupInput,
} from '../support/seed';
import { expect, test } from '../support/test';

/** The content of valid-v1.json. */
const VALID_BACKUP = JSON.parse(readBackupFixture('valid-v1')) as IBackupInput;

/** The chapters valid-v1.json holds, newest first. */
const VALID_BACKUP_NAMES = ['Backup Caro-Kann', 'Backup Italian'];

/** Formats a date as YYYY-MM-DD in local time, the way the backup's file name does. */
const formatFileDate = (date: Date) => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

/** Exports a backup through the Backup menu and reads the file it saves. */
const exportBackup = async (home: HomePage) => {
  const download = home.page.waitForEvent('download');
  await home.clickBackupMenuItem('Export backup');
  const file = await download;

  return {
    fileName: file.suggestedFilename(),
    text: fs.readFileSync(await file.path(), 'utf8'),
  };
};

/** Chooses a backup file and confirms the replace. */
const replaceWithBackup = async (home: HomePage, text: string) => {
  await chooseBackupFile(home, text);
  await home.confirmDialog.getByRole('button', { name: 'Replace' }).click();
};

/** Reads the settings the Settings dropdown shows, then closes it. */
const readShownSettings = async (home: HomePage) => {
  await home.openSettings();
  const popover = home.settingsPopover;
  const animation = popover.getByRole('group', { name: 'Animation speed' });

  const settings = {
    sound: await popover.getByRole('switch', { name: 'Sounds' }).isChecked(),
    replyDelayMs: Number(
      await popover.getByRole('slider', { name: 'Reply delay' }).getAttribute('aria-valuenow'),
    ),
    animation: await animation.locator('[aria-pressed="true"]').textContent(),
    moveHints: await popover.getByRole('switch', { name: 'Move hints' }).isChecked(),
    comments: await popover.getByRole('switch', { name: 'Comments in drills' }).isChecked(),
  };

  await home.page.keyboard.press('Escape');
  return settings;
};

const BACKUP_SETTINGS = {
  sound: false,
  replyDelayMs: 1500,
  animation: 'Fast',
  moveHints: false,
  comments: false,
};

const DEFAULT_SHOWN_SETTINGS = {
  sound: true,
  replyDelayMs: 500,
  animation: 'Normal',
  moveHints: true,
  comments: true,
};

test.describe('Backup', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
  });

  test.describe('export', () => {
    test('saves every chapter and the settings as source data only', async ({ home }) => {
      await restoreBackup(home, VALID_BACKUP);

      const { fileName, text } = await exportBackup(home);
      const backup = JSON.parse(text) as Record<string, unknown>;
      const source = JSON.parse(readBackupFixture('valid-v1')) as Record<string, unknown[]>;

      expect(fileName).toBe(`mainline-backup-${formatFileDate(new Date())}.json`);
      expect(backup).toMatchObject({
        format: 'chess-drill-backup',
        version: 1,
        appVersion: expect.any(String) as unknown,
        settings: source.settings,
      });

      const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
      const chapters = (backup.chapters as { name: string }[]).toSorted(byName);
      expect(chapters).toEqual((source.chapters as { name: string }[]).toSorted(byName));
    });

    test('is off while there are no chapters, and on after the first one', async ({ home }) => {
      const exportItem = home.page.getByRole('menuitem', { name: 'Export backup' });

      await home.page.getByRole('button', { name: 'Backup', exact: true }).click();
      await expect(exportItem).toHaveAttribute('aria-disabled', 'true');
      await home.page.keyboard.press('Escape');

      await restoreBackup(home, { chapters: [{ name: 'First', side: 'white', pgn: PGN.oneLine }] });

      await home.page.getByRole('button', { name: 'Backup', exact: true }).click();
      await expect(exportItem).not.toHaveAttribute('aria-disabled', 'true');
    });

    test('brings everything back after a round trip', async ({ home }) => {
      await restoreBackup(home, VALID_BACKUP);
      const { text } = await exportBackup(home);

      for (const name of VALID_BACKUP_NAMES) await home.deleteChapter(name);
      await expect(home.emptyState).toBeVisible();
      await home.openSettings();
      await home.settingsPopover.getByRole('switch', { name: 'Sounds' }).click();
      await home.page.keyboard.press('Escape');

      await chooseBackupFile(home, text);
      const dialog = home.page.getByRole('alertdialog', {
        name: 'Restore 2 chapters from the backup?',
      });
      await expect(dialog).toContainText(
        'Your settings will be replaced by the ones in the backup.',
      );
      await dialog.getByRole('button', { name: 'Replace' }).click();

      await expect(home.rowNames).toHaveText(VALID_BACKUP_NAMES);
      await expect(home.row('Backup Italian')).toContainText('White');
      await expect(home.row('Backup Italian')).toContainText('1 Oct 2026');
      await expect(home.row('Backup Caro-Kann')).toContainText('Black');
      expect(await readShownSettings(home)).toEqual(BACKUP_SETTINGS);
    });

    test('says so when the backup cannot be built', async ({ home, page }) => {
      await restoreBackup(home, { chapters: [{ name: 'Kept', side: 'white', pgn: PGN.oneLine }] });
      await failIdb(page, { store: 'chapters', operation: 'getAll', errorName: 'UnknownError' });

      await home.clickBackupMenuItem('Export backup');

      const toast = home.toast('The backup could not be exported');
      await expect(toast).toContainText('Something went wrong. Try again.');
    });
  });

  test.describe('import', () => {
    test.describe('with chapters on the device', () => {
      test.beforeEach(async ({ home }) => {
        await restoreBackup(home, {
          chapters: [
            { name: 'Mine one', side: 'white', pgn: PGN.oneLine },
            { name: 'Mine two', side: 'black', pgn: PGN.twoLines },
            { name: 'Mine three', side: 'both', pgn: PGN.otherLine },
          ],
        });
      });

      test('warns what will be lost, and changes nothing on Cancel', async ({ home }) => {
        await chooseBackupFile(home, readBackupFixture('valid-v1'));

        const dialog = home.page.getByRole('alertdialog', {
          name: 'Replace your 3 chapters with 2 from the backup?',
        });
        await expect(dialog).toContainText(
          'All chapters and drills on this device will be replaced by the 2 chapters in the backup.',
        );
        await expect(dialog).toContainText('This can’t be undone');

        await dialog.getByRole('button', { name: 'Cancel' }).click();
        await expect(dialog).toBeHidden();
        await expect(home.rowNames).toHaveCount(3);
      });

      test('replaces every chapter and the settings on Replace', async ({ home }) => {
        await replaceWithBackup(home, readBackupFixture('valid-v1'));

        await expect(home.toast('Backup restored')).toContainText('2 chapters and your settings.');
        await expect(home.rowNames).toHaveText(VALID_BACKUP_NAMES);
        expect(await readShownSettings(home)).toEqual(BACKUP_SETTINGS);
      });

      test('replaces the chapters with none from an empty backup', async ({ home }) => {
        await chooseBackupFile(home, readBackupFixture('empty-chapters'));

        const dialog = home.page.getByRole('alertdialog', {
          name: 'Replace your 3 chapters with 0 from the backup?',
        });
        await dialog.getByRole('button', { name: 'Replace' }).click();

        await expect(home.emptyState).toBeVisible();
      });

      test('keeps the saved session', async ({ home }) => {
        await home.trainButton('Mine one').click();
        await expect(home.page).toHaveURL(/\/training$/);
        await home.goHome();

        await replaceWithBackup(home, readBackupFixture('valid-v1'));
        await expect(home.toast('Backup restored')).toBeVisible();
        await home.reload();

        await expect(home.resumeButton).toBeVisible();
      });

      test('reads the same file when it is chosen twice in a row', async ({ home }) => {
        const text = readBackupFixture('valid-v1');
        await replaceWithBackup(home, text);
        await expect(home.rowNames).toHaveText(VALID_BACKUP_NAMES);

        await chooseBackupFile(home, text);

        await expect(home.confirmDialog).toBeVisible();
      });
    });

    test.describe('with no chapters on the device', () => {
      test('fills in what an older backup leaves out', async ({ home }) => {
        await chooseBackupFile(home, readBackupFixture('old-minimal'));

        await expect(home.rowNames).toHaveText(['Minimal chapter']);
        await expect(home.row('Minimal chapter')).toContainText('Both');
        await expect(home.row('Minimal chapter')).toContainText(formatAddedDate(new Date()));
        await expect(home.countLine).toHaveText('1 chapter · 2 drills');
        expect(await readShownSettings(home)).toEqual(DEFAULT_SHOWN_SETTINGS);
      });

      test('asks first when the only chapters stored cannot be read', async ({ home, page }) => {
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
        await expect(home.emptyState).toBeVisible();

        await chooseBackupFile(home, readBackupFixture('valid-v1'));

        const dialog = page.getByRole('alertdialog', {
          name: 'Restore 2 chapters from the backup?',
        });
        await expect(dialog).toContainText('1 chapter that could not be read will be deleted.');
        await dialog.getByRole('button', { name: 'Replace' }).click();

        await expect(home.rowNames).toHaveText(VALID_BACKUP_NAMES);
      });

      test('keeps every chapter when two share an id', async ({ home }) => {
        const id = 'b7a4c1de-0002-4000-8000-000000000001';

        await restoreBackup(home, {
          chapters: [
            { id, name: 'Same id A', side: 'white', pgn: PGN.oneLine },
            { id, name: 'Same id B', side: 'black', pgn: PGN.otherLine },
          ],
        });

        await expect(home.rowNames).toHaveCount(2);
      });

      test('restores on the page when the parser cannot load', async ({ home, page }) => {
        await failPgnWorker(page, 'load');

        await chooseBackupFile(home, readBackupFixture('valid-v1'));

        await expect(home.rowNames).toHaveText(VALID_BACKUP_NAMES);
        await expect(home.countLine).toHaveText('2 chapters · 3 drills');
      });
    });

    test.describe('a file that cannot be restored', () => {
      test.beforeEach(async ({ home }) => {
        await restoreBackup(home, {
          chapters: [{ name: 'Keep me', side: 'white', pgn: PGN.oneLine }],
          settings: { sound: false },
        });
      });

      test.afterEach(async ({ home }) => {
        await clearFaults(home.page);
        await home.reload();

        await expect(home.rowNames).toHaveText(['Keep me']);
        expect((await readShownSettings(home)).sound).toBe(false);
      });

      const cases: { title: string; file: () => string; reason: string }[] = [
        {
          title: 'a file that is not JSON',
          file: () => 'this is { not json',
          reason: 'This file is not a Mainline backup.',
        },
        {
          title: 'JSON from another app',
          file: () => readBackupFixture('not-a-backup'),
          reason: 'This file is not a Mainline backup.',
        },
        {
          title: 'a backup whose chapters are not a list',
          file: () => JSON.stringify({ format: 'chess-drill-backup', version: 1, chapters: 'x' }),
          reason: 'This file is not a Mainline backup.',
        },
        {
          title: 'a backup from a newer version',
          file: () => {
            return buildBackup({
              chapters: [{ name: 'From the future', side: 'white', pgn: PGN.oneLine }],
              version: Number.MAX_SAFE_INTEGER,
            });
          },
          reason: 'It was made by a newer version of Mainline. Update the app, then try again.',
        },
        {
          title: 'a chapter with a bad field',
          file: () => readBackupFixture('invalid-chapter-named'),
          reason: 'Chapter 2, "Sideless chapter", can\'t be read.',
        },
        {
          title: 'a chapter with no name',
          file: () => readBackupFixture('invalid-chapter-unnamed'),
          reason: "Chapter 2 can't be read.",
        },
        {
          title: 'a chapter with an illegal move',
          file: () => readBackupFixture('bad-pgn-chapter'),
          reason: 'Chapter 1, "Illegal chapter", can\'t be read.',
        },
        {
          title: 'two chapters with the same name',
          file: () => readBackupFixture('duplicate-names'),
          reason: 'Two chapters are named "najdorf". Rename one, then try again.',
        },
      ];

      for (const { title, file, reason } of cases) {
        test(`refuses ${title}`, async ({ home }) => {
          await chooseBackupFile(home, file());

          await expect(home.toast('The backup can’t be restored')).toContainText(reason);
          await expect(home.confirmDialog).toBeHidden();
        });
      }

      test('names the problem in a chapter with an illegal move', async ({ home }) => {
        await chooseBackupFile(home, readBackupFixture('bad-pgn-chapter'));

        await expect(home.toast('The backup can’t be restored')).toContainText(
          'is not legal in this position.',
        );
      });

      test('says storage is full and keeps all the old data', async ({ home, page }) => {
        await fillStorage(page, 'chapters');

        await replaceWithBackup(home, readBackupFixture('valid-v1'));

        await expect(home.toast('Storage is full')).toContainText(
          'Export a backup and delete chapters you no longer need.',
        );
        await expect(home.rowNames).toHaveText(['Keep me']);
      });

      test('says the restore failed and keeps the old data', async ({ home, page }) => {
        await failIdb(page, { store: 'chapters', operation: 'add', errorName: 'UnknownError' });

        await replaceWithBackup(home, readBackupFixture('valid-v1'));

        await expect(home.toast('The backup could not be restored')).toContainText(
          'Something went wrong. Try again.',
        );
      });

      test('keeps the old chapters when the settings fail to save', async ({ home, page }) => {
        await failIdb(page, { store: 'meta', operation: 'put', errorName: 'UnknownError' });

        await replaceWithBackup(home, readBackupFixture('valid-v1'));

        await expect(home.toast('The backup could not be restored')).toBeVisible();
      });

      test('says the backup could not be read when the parser crashes', async ({ home, page }) => {
        await failPgnWorker(page, 'crash');

        await chooseBackupFile(home, readBackupFixture('valid-v1'));

        await expect(home.toast('The backup could not be read')).toContainText(
          'Something went wrong. Try again.',
        );
      });
    });
  });
});
