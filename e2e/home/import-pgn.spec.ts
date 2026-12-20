import type { Locator } from '@playwright/test';

import {
  failPgnWorker,
  clearFaults,
  delayPgnWorker,
  failIdb,
  fillStorage,
} from '../support/faults';
import type { HomePage } from '../support/home-page';
import {
  PGN,
  formatAddedDate,
  importChapter,
  readPgnExpected,
  readPgnFixture,
  readPgnInDialog,
  restoreBackup,
} from '../support/seed';
import { expect, test } from '../support/test';

/** Finds the parts of the Import PGN dialog a test reads or clicks. */
const getDialogParts = (home: HomePage) => {
  const dialog = home.importDialog;

  return {
    dialog,
    pgnField: dialog.getByLabel('PGN text'),
    nameField: dialog.getByRole('textbox', { name: /Chapter name/ }),
    continueButton: dialog.getByRole('button', { name: 'Continue' }),
    tryAgainButton: dialog.getByRole('button', { name: 'Try again' }),
    saveButton: dialog.getByRole('button', { name: 'Save chapter' }),
    cancelButton: dialog.getByRole('button', { name: 'Cancel' }),
    readError: dialog.getByRole('alert').filter({ hasText: "We couldn't read this PGN" }),
    duplicates: dialog.getByRole('status').filter({ hasText: 'Possible duplicates' }),
    sideOption: (label: string) => dialog.getByRole('button', { name: label, exact: true }),
  };
};

/** Chooses a file through the dialog's Choose file button. */
const choosePgnFile = async (home: HomePage, name: string, content: string | Buffer) => {
  const chooser = home.page.waitForEvent('filechooser');
  await home.importDialog.getByRole('button', { name: 'Choose file' }).click();
  await (await chooser).setFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(content) });
};

/** Reads the rows of the dialog's drill list. */
const getDrillRows = (dialog: Locator) => dialog.getByRole('listitem');

test.describe('Import a PGN', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
  });

  test.describe('reading the PGN', () => {
    test('finds the drills, names the chapter from [Event] and picks Both', async ({ home }) => {
      const { dialog, nameField, sideOption, saveButton } = getDialogParts(home);
      await readPgnInDialog(home, readPgnFixture('prd-example'));

      await expect(dialog.getByText('3 drills found')).toBeVisible();
      await expect(nameField).toHaveValue('PRD example');
      await expect(sideOption('Both')).toHaveAttribute('aria-pressed', 'true');
      await expect(saveButton).toBeEnabled();
    });

    test('names the chapter from [Opening] before [Event]', async ({ home }) => {
      const { nameField } = getDialogParts(home);
      await readPgnInDialog(home, `[Event "Club game"]\n[Opening "Ruy Lopez"]\n\n${PGN.oneLine}`);

      await expect(nameField).toHaveValue('Ruy Lopez');
    });

    test('leaves the name empty and Save off when the PGN has no name', async ({ home }) => {
      const { nameField, saveButton } = getDialogParts(home);
      await readPgnInDialog(home, PGN.oneLine);

      await expect(nameField).toHaveValue('');
      await expect(saveButton).toBeDisabled();

      await nameField.fill('Named by hand');
      await expect(saveButton).toBeEnabled();
    });

    test('reads a file chosen with Choose file', async ({ home }) => {
      const { dialog } = getDialogParts(home);
      await home.addChapterButton.click();

      await choosePgnFile(home, 'albin.pgn', readPgnFixture('albin-countergambit'));

      await expect(dialog.getByText('14 drills found')).toBeVisible();
      await expect(getDrillRows(dialog).last()).toHaveText('and 10 more');
    });

    test('reads a file dropped on the drop zone', async ({ home, page }) => {
      const { dialog } = getDialogParts(home);
      await home.addChapterButton.click();

      const dataTransfer = await page.evaluateHandle((text) => {
        const transfer = new DataTransfer();
        transfer.items.add(new File([text], 'dropped.pgn', { type: 'application/x-chess-pgn' }));
        return transfer;
      }, readPgnFixture('prd-example'));

      const dropZone = dialog.getByText('Or drop a .pgn file here').locator('..');
      await dropZone.dispatchEvent('dragenter', { dataTransfer });
      await dropZone.dispatchEvent('dragover', { dataTransfer });
      await dropZone.dispatchEvent('drop', { dataTransfer });

      await expect(dialog.getByText('3 drills found')).toBeVisible();
    });

    test('lists the first 4 drills and how many more there are', async ({ home }) => {
      const { dialog } = getDialogParts(home);
      await readPgnInDialog(home, PGN.sixLines);

      await expect(dialog.getByText('Drills (6)')).toBeVisible();
      await expect(getDrillRows(dialog)).toHaveCount(5);
      await expect(getDrillRows(dialog).last()).toHaveText('and 2 more');
    });

    test('lists every drill when there are no more than 5', async ({ home }) => {
      const { dialog } = getDialogParts(home);
      await readPgnInDialog(home, PGN.fiveLines);

      await expect(getDrillRows(dialog)).toHaveCount(5);
      await expect(dialog.getByText(/^and \d+ more$/)).toBeHidden();
    });

    for (const fixture of [
      'annotations',
      'fen-start',
      'castling-promotion',
      'en-passant',
      'nested-variations',
    ]) {
      test(`imports ${fixture}.pgn with the drills it holds`, async ({ home }) => {
        const drillCount = readPgnExpected(fixture).lines?.length ?? 0;
        const noun = drillCount === 1 ? 'drill' : 'drills';

        await importChapter(home, { pgn: readPgnFixture(fixture), name: fixture });

        await expect(home.countLine).toHaveText(`1 chapter · ${drillCount} ${noun}`);
        await expect(home.row(fixture)).toContainText(String(drillCount));
      });
    }
  });

  test.describe('saving the chapter', () => {
    test('lists the new chapter first, with its side, drills and date', async ({ home }) => {
      await restoreBackup(home, {
        chapters: [
          {
            name: 'Older',
            side: 'black',
            pgn: PGN.otherLine,
            createdAt: '2026-01-01T10:00:00.000Z',
          },
        ],
      });

      await importChapter(home, {
        pgn: readPgnFixture('prd-example'),
        name: 'Newer',
        side: 'White',
      });

      await expect(home.rowNames).toHaveText(['Newer', 'Older']);
      await expect(home.row('Newer')).toContainText('White');
      await expect(home.row('Newer')).toContainText('3');
      await expect(home.row('Newer')).toContainText(formatAddedDate(new Date()));
    });

    test('keeps names in any script, emoji included, and trims spaces', async ({ home }) => {
      await importChapter(home, { pgn: PGN.oneLine, name: 'Сицилианская 🐉 защита' });
      await importChapter(home, { pgn: PGN.otherLine, name: '   Padded name   ' });

      await expect(home.row('Сицилианская 🐉 защита')).toBeVisible();
      await expect(home.row('Padded name')).toBeVisible();
    });

    test('saves nothing on Cancel and starts empty next time', async ({ home }) => {
      const { pgnField, nameField, cancelButton } = getDialogParts(home);
      await readPgnInDialog(home, readPgnFixture('prd-example'));
      await expect(nameField).toBeVisible();

      await cancelButton.click();
      await expect(home.importDialog).toBeHidden();
      await expect(home.emptyState).toBeVisible();

      await home.addChapterButton.click();
      await expect(pgnField).toHaveValue('');
    });

    test('closes on an outside click only before the PGN is read', async ({ home, page }) => {
      const { nameField } = getDialogParts(home);

      await home.addChapterButton.click();
      await page.mouse.click(5, 5);
      await expect(home.importDialog).toBeHidden();

      await readPgnInDialog(home, readPgnFixture('prd-example'));
      await expect(nameField).toBeVisible();
      await page.mouse.click(5, 5);
      await expect(home.importDialog).toBeVisible();
    });
  });

  test.describe('duplicate detection', () => {
    test('lists a chapter that holds every line, and still saves', async ({ home }) => {
      const { duplicates } = getDialogParts(home);
      await importChapter(home, { pgn: PGN.fourLines, name: 'Saved four' });

      await readPgnInDialog(home, PGN.fourLines);

      await expect(duplicates).toContainText('Saved four');
      await expect(duplicates).toContainText('100% of lines already saved');

      await getDialogParts(home).nameField.fill('Copy of four');
      await getDialogParts(home).saveButton.click();
      await expect(home.rowNames).toHaveCount(2);
    });

    test('lists a chapter that holds exactly 75% of the lines', async ({ home }) => {
      const { duplicates } = getDialogParts(home);
      await importChapter(home, { pgn: PGN.fourLines, name: 'Saved four' });

      await readPgnInDialog(home, '1. e4 e5 (1... c5) (1... e6) (1... d5) *');

      await expect(duplicates).toContainText('75% of lines already saved');
    });

    test('lists nothing below 75%', async ({ home }) => {
      const { dialog, duplicates } = getDialogParts(home);
      await importChapter(home, { pgn: PGN.fourLines, name: 'Saved four' });

      await readPgnInDialog(home, '1. e4 e5 (1... c5) (1... d5) *');

      await expect(dialog.getByText('3 drills found')).toBeVisible();
      await expect(duplicates).toBeHidden();
    });

    test('lists several matches, the closest first', async ({ home }) => {
      const { duplicates } = getDialogParts(home);
      await restoreBackup(home, {
        chapters: [
          { name: 'Partial match', side: 'black', pgn: '1. e4 e5 (1... c5) (1... e6) (1... d5) *' },
          { name: 'Full match', side: 'black', pgn: PGN.fourLines },
        ],
      });

      await readPgnInDialog(home, PGN.fourLines);

      await expect(duplicates.getByRole('listitem')).toHaveText([
        /Full match.*100%/,
        /Partial match.*75%/,
      ]);
    });
  });

  test.describe('a PGN that cannot be read', () => {
    for (const fixture of ['malformed', 'multi-game', 'no-moves', 'invalid-fen', 'illegal-move']) {
      test(`names the problem in ${fixture}.pgn`, async ({ home }) => {
        const { readError, tryAgainButton } = getDialogParts(home);

        await readPgnInDialog(home, readPgnFixture(fixture));

        await expect(readError).toContainText(
          `${readPgnExpected(fixture).error} Fix the text and try again.`,
        );
        await expect(tryAgainButton).toBeEnabled();
      });
    }

    test('reads the fixed text on Try again', async ({ home }) => {
      const { dialog, pgnField, readError, tryAgainButton } = getDialogParts(home);
      await readPgnInDialog(home, readPgnFixture('malformed'));
      await expect(readError).toBeVisible();

      await pgnField.fill(readPgnFixture('prd-example'));
      await tryAgainButton.click();

      await expect(dialog.getByText('3 drills found')).toBeVisible();
    });

    test('keeps Continue and Try again off without text', async ({ home }) => {
      const { pgnField, continueButton, tryAgainButton, readError } = getDialogParts(home);
      await home.addChapterButton.click();

      await expect(continueButton).toBeDisabled();
      await pgnField.fill('  \n\t ');
      await expect(continueButton).toBeDisabled();

      await pgnField.fill(readPgnFixture('malformed'));
      await continueButton.click();
      await expect(readError).toBeVisible();
      await pgnField.fill('   ');
      await expect(tryAgainButton).toBeDisabled();
    });

    test('shows the error and the text of a chosen file that is not PGN', async ({ home }) => {
      const { pgnField, readError } = getDialogParts(home);
      const prose = 'Dear diary, today I played the Sicilian and lost in twelve moves.';
      await home.addChapterButton.click();

      await choosePgnFile(home, 'notes.txt', prose);

      await expect(readError).toBeVisible();
      await expect(pgnField).toHaveValue(prose);
    });

    test('shows the error for a binary file', async ({ home }) => {
      const { readError } = getDialogParts(home);
      const bytes = Buffer.from(Array.from({ length: 512 }, (_, index) => (index * 37) % 256));
      await home.addChapterButton.click();

      await choosePgnFile(home, 'image.pgn', bytes);

      await expect(readError).toBeVisible();
    });
  });

  test.describe('a chapter name that cannot be saved', () => {
    test('refuses a name taken by another chapter, ignoring case and spaces', async ({ home }) => {
      const { dialog, nameField, saveButton } = getDialogParts(home);
      await importChapter(home, { pgn: PGN.oneLine, name: 'Najdorf Line' });

      await readPgnInDialog(home, PGN.otherLine);
      await nameField.fill('najdorf  LINE');

      await expect(dialog.getByText('Name already exists. Pick another name.')).toBeVisible();
      await expect(saveButton).toBeDisabled();
    });

    test('allows 80 characters and refuses 81, counting an emoji as one', async ({ home }) => {
      const { dialog, nameField, saveButton } = getDialogParts(home);
      const tooLong = dialog.getByText('Name is too long. Use at most 80 characters.');
      await readPgnInDialog(home, PGN.oneLine);

      await nameField.fill('🐴'.repeat(81));
      await expect(tooLong).toBeVisible();
      await expect(saveButton).toBeDisabled();

      await nameField.fill('🐴'.repeat(80));
      await expect(tooLong).toBeHidden();
      await expect(saveButton).toBeEnabled();
    });

    test('keeps Save off for a name of only spaces', async ({ home }) => {
      const { nameField, saveButton } = getDialogParts(home);
      await readPgnInDialog(home, PGN.oneLine);

      await nameField.fill('    ');

      await expect(saveButton).toBeDisabled();
    });
  });

  test.describe('failures outside the PGN', () => {
    test('reads and saves on the page when the parser cannot load', async ({ home, page }) => {
      const { dialog, nameField, saveButton } = getDialogParts(home);
      await failPgnWorker(page, 'load');

      await readPgnInDialog(home, readPgnFixture('prd-example'));
      await expect(dialog.getByText('3 drills found')).toBeVisible();

      await nameField.fill('Parsed on the page');
      await saveButton.click();
      await expect(home.rowNames).toHaveText(['Parsed on the page']);
      await expect(home.countLine).toHaveText('1 chapter · 3 drills');
    });

    test('says reading failed when the parser crashes, and reads again after', async ({
      home,
      page,
    }) => {
      const { dialog, readError, tryAgainButton } = getDialogParts(home);
      await failPgnWorker(page, 'crash');

      await readPgnInDialog(home, readPgnFixture('prd-example'));
      await expect(readError).toContainText('Something went wrong while reading it. Try again.');

      await clearFaults(page);
      await tryAgainButton.click();
      await expect(dialog.getByText('3 drills found')).toBeVisible();
    });

    test('says storage is full, keeps the dialog, and saves once there is room', async ({
      home,
      page,
    }) => {
      const { dialog, nameField, saveButton } = getDialogParts(home);
      await readPgnInDialog(home, readPgnFixture('prd-example'));
      await nameField.fill('Too big today');
      await fillStorage(page, 'chapters');

      await saveButton.click();

      const alert = dialog.getByRole('alert').filter({ hasText: 'Storage is full' });
      await expect(alert).toContainText('Export a backup and delete chapters you no longer need.');
      await expect(dialog).toBeVisible();

      await clearFaults(page);
      await saveButton.click();
      await expect(dialog).toBeHidden();
      await expect(home.rowNames).toHaveText(['Too big today']);
    });

    test('says the chapter could not be saved when storage fails otherwise', async ({
      home,
      page,
    }) => {
      const { dialog, nameField, saveButton, cancelButton } = getDialogParts(home);
      await readPgnInDialog(home, readPgnFixture('prd-example'));
      await nameField.fill('Unlucky');
      await failIdb(page, { store: 'chapters', operation: 'add', errorName: 'UnknownError' });

      await saveButton.click();

      const alert = dialog.getByRole('alert').filter({ hasText: 'The chapter could not be saved' });
      await expect(alert).toContainText('Something went wrong. Try again.');

      await cancelButton.click();
      await expect(home.emptyState).toBeVisible();
    });

    test('ignores a read that finishes after the dialog was closed', async ({ home, page }) => {
      const { dialog, pgnField, cancelButton } = getDialogParts(home);
      await delayPgnWorker(page, 1000);

      await readPgnInDialog(home, readPgnFixture('prd-example'));
      await cancelButton.click();
      await home.addChapterButton.click();
      // Gives the held-back read time to finish.
      await page.waitForTimeout(1500);

      await expect(pgnField).toHaveValue('');
      await expect(dialog.getByText('3 drills found')).toBeHidden();
    });
  });
});
