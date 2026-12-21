import { clearFaults, fillStorage } from '../support/faults';
import { PGN, readPgnFixture, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';

const ITALIAN_PGN = readPgnFixture('prd-example');

test.describe("Edit a chapter's details", () => {
  test.beforeEach(async ({ chapter, home }) => {
    await home.goto();
    await restoreBackup(home, {
      chapters: [
        { name: 'Italian Game', side: 'white', pgn: ITALIAN_PGN },
        { name: 'Scandinavian', side: 'black', pgn: PGN.oneLine },
      ],
    });
    await chapter.open('Italian Game');
  });

  test.describe('saving', () => {
    test('fills the form with the current details, and changes nothing on Cancel', async ({
      chapter,
    }) => {
      await chapter.editButton.click();

      await expect(chapter.titleField).toHaveValue('Italian Game');
      await expect(chapter.sideGroup.getByRole('button', { name: 'White' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(chapter.pgnField).toHaveValue(ITALIAN_PGN);

      await chapter.titleField.fill('Something else');
      await chapter.cancelButton.click();

      await expect(chapter.titleField).toBeHidden();
      await expect(chapter.heading).toHaveText('Italian Game');
      await expect(chapter.details).toContainText('Italian Game');
    });

    test('renames the chapter, here and on Home, after a reload too', async ({ chapter, home }) => {
      await chapter.editButton.click();
      await chapter.titleField.fill('Italian Classic');
      await chapter.saveButton.click();

      await expect(chapter.titleField).toBeHidden();
      await expect(chapter.heading).toHaveText('Italian Classic');

      await chapter.reload();
      await expect(chapter.heading).toHaveText('Italian Classic');

      await chapter.backLink.click();
      await expect(home.row('Italian Classic')).toBeVisible();
      await expect(home.row('Italian Game')).toHaveCount(0);
    });

    test('changes the target side, here and on Home', async ({ chapter, home }) => {
      await chapter.editButton.click();
      await chapter.sideGroup.getByRole('button', { name: 'Black' }).click();
      await chapter.saveButton.click();

      await expect(chapter.details).toContainText('Black');

      await chapter.backLink.click();
      await home.sideOption('Black').click();
      await expect(home.rowNames).toContainText(['Italian Game']);
    });

    test('rebuilds the drills from an edited PGN, here and on Home', async ({ chapter, home }) => {
      await chapter.editButton.click();
      await chapter.pgnField.fill(PGN.fourLines);
      await chapter.saveButton.click();

      await expect(chapter.drillRows).toHaveCount(4);
      await expect(chapter.metaLine).toContainText('4 drills');

      await chapter.backLink.click();
      await expect(home.countLine).toHaveText('2 chapters · 5 drills');
    });

    test('accepts its own name written in another case', async ({ chapter }) => {
      await chapter.editButton.click();
      await chapter.titleField.fill('italian game');

      await expect(chapter.saveButton).toBeEnabled();
      await chapter.saveButton.click();

      await expect(chapter.heading).toHaveText('italian game');
    });
  });

  test.describe('refusing', () => {
    test("refuses another chapter's name, ignoring case", async ({ chapter }) => {
      await chapter.editButton.click();
      await chapter.titleField.fill('scandinavian');

      await expect(chapter.details).toContainText('Name already exists. Pick another name.');
      await expect(chapter.saveButton).toBeDisabled();
    });

    test('refuses an empty or too long title', async ({ chapter }) => {
      await chapter.editButton.click();

      await chapter.titleField.fill('   ');
      await expect(chapter.saveButton).toBeDisabled();

      await chapter.titleField.fill('a'.repeat(81));
      await expect(chapter.details).toContainText('Name is too long. Use at most 80 characters.');
      await expect(chapter.saveButton).toBeDisabled();
    });

    test('refuses an empty PGN', async ({ chapter }) => {
      await chapter.editButton.click();

      await chapter.pgnField.fill('');

      await expect(chapter.saveButton).toBeDisabled();
    });

    test('shows why a PGN cannot be read in place of its help, and saves nothing', async ({
      chapter,
    }) => {
      await chapter.editButton.click();
      await expect(chapter.details).toContainText('Saving re-checks the PGN');

      await chapter.pgnField.fill('1. e4 e5 2. Ke3 *');
      await chapter.saveButton.click();

      await expect(chapter.details).toContainText("We couldn't read this PGN.");
      await expect(chapter.details).not.toContainText('Saving re-checks the PGN');
      await expect(chapter.pgnField).toHaveAttribute('aria-invalid', 'true');

      await chapter.cancelButton.click();
      await chapter.reload();
      await expect(chapter.drillRows).toHaveCount(3);
    });

    test('keeps the edits open and the chapter unchanged when storage is full', async ({
      chapter,
      page,
    }) => {
      await chapter.editButton.click();
      await chapter.titleField.fill('Italian Classic');
      await fillStorage(page, 'chapters');

      await chapter.saveButton.click();

      await expect(chapter.details.getByRole('alert')).toContainText('Storage is full');
      await expect(chapter.titleField).toHaveValue('Italian Classic');

      await clearFaults(page);
      await chapter.reload();
      await expect(chapter.heading).toHaveText('Italian Game');
    });
  });
});
