import { failPgnWorker, fillStorage } from '../support/faults';
import type { HomePage } from '../support/home-page';
import { PGN, restoreBackup } from '../support/seed';
import { expect, test } from '../support/test';

/** Starts training a chapter that has one drill and a fixed side, and goes back Home. */
const startSingleDrillSession = async (home: HomePage, name: string) => {
  await home.trainButton(name).click();
  await expect(home.page).toHaveURL(/\/training$/);
  await home.goHome();
};

test.describe('Start a session from Home', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
    await restoreBackup(home, {
      chapters: [
        { name: 'White one', side: 'white', pgn: PGN.oneLine },
        { name: 'Black two', side: 'black', pgn: PGN.twoLines },
        { name: 'Both one', side: 'both', pgn: PGN.otherLine },
      ],
    });
  });

  test.describe('selecting chapters', () => {
    test('turns Train selected on and counts the checked chapters', async ({ home }) => {
      await expect(home.trainSelectedButton).toBeDisabled();
      await expect(home.trainSelectedButton).toHaveText('Train selected');

      await home.rowCheckbox('White one').check();
      await home.rowCheckbox('Black two').check();

      await expect(home.trainSelectedButton).toBeEnabled();
      await expect(home.trainSelectedButton).toHaveText('Train selected · 2');
    });

    test('selects and deselects all shown chapters', async ({ home }) => {
      await expect(home.selectAll).toHaveAccessibleName('Select all 3');
      await home.selectAll.check();

      for (const name of ['White one', 'Black two', 'Both one']) {
        await expect(home.rowCheckbox(name)).toBeChecked();
      }

      await expect(home.selectAll).toHaveAccessibleName('Deselect all 3');
      await home.selectAll.uncheck();
      await expect(home.trainSelectedButton).toBeDisabled();
    });

    test('selects only the chapters the filter shows', async ({ home }) => {
      await home.sideOption('White').click();
      await expect(home.selectAll).toHaveAccessibleName('Select all 1');

      await home.selectAll.check();
      await home.sideOption('All').click();

      await expect(home.rowCheckbox('White one')).toBeChecked();
      await expect(home.rowCheckbox('Black two')).not.toBeChecked();
      await expect(home.trainSelectedButton).toHaveText('Train selected · 1');
    });

    test('keeps hidden chapters selected while a filter is on', async ({ home }) => {
      await home.rowCheckbox('Black two').check();
      await home.sideOption('White').click();

      await expect(home.trainSelectedButton).toHaveText('Train selected · 1');

      await home.rowCheckbox('White one').check();
      await expect(home.trainSelectedButton).toHaveText('Train selected · 2');
    });

    test('drops a deleted chapter from the selection', async ({ home }) => {
      await home.rowCheckbox('White one').check();
      await home.rowCheckbox('Black two').check();

      await home.deleteChapter('Black two');

      await expect(home.trainSelectedButton).toHaveText('Train selected · 1');
    });
  });

  test.describe('starting', () => {
    test('starts at once for one drill with a fixed side', async ({ home, page }) => {
      await home.trainButton('White one').click();

      await expect(page).toHaveURL(/\/training$/);
    });

    test('starts a learn session the same way', async ({ home, page }) => {
      await home.learnButton('White one').click();

      await expect(page).toHaveURL(/\/training$/);
    });

    test('asks for the order when there are several drills', async ({ home, page }) => {
      await home.trainButton('Black two').click();

      await expect(home.startPopover).toBeVisible();
      await expect(home.startPopover.getByText('Order')).toBeVisible();
      await expect(home.startPopover.getByText('Side', { exact: true })).toBeHidden();

      await home.startPopover.getByRole('button', { name: 'Start' }).click();
      await expect(page).toHaveURL(/\/training$/);
    });

    test('asks for the side for a Both chapter', async ({ home }) => {
      await home.trainButton('Both one').click();

      await expect(home.startPopover.getByText('Side', { exact: true })).toBeVisible();
      await expect(home.startPopover.getByText('Order')).toBeHidden();

      for (const side of ['White', 'Black', 'Both']) {
        await expect(
          home.startPopover.getByRole('button', { name: side, exact: true }),
        ).toBeVisible();
      }
    });

    test('asks for order and side for several selected chapters', async ({ home }) => {
      await home.rowCheckbox('White one').check();
      await home.rowCheckbox('Both one').check();

      await home.trainSelectedButton.click();

      await expect(home.startPopover.getByText('Order')).toBeVisible();
      await expect(home.startPopover.getByText('Side', { exact: true })).toBeVisible();
    });

    test('remembers the order picked last time', async ({ home, page }) => {
      const shuffled = home.startPopover.getByRole('button', { name: 'Shuffled' });
      await home.trainButton('Black two').click();
      await shuffled.click();
      await page.keyboard.press('Escape');

      await home.reload();
      await home.trainButton('Black two').click();

      await expect(shuffled).toHaveAttribute('aria-pressed', 'true');
    });
  });

  test.describe('with a saved session', () => {
    test('offers Resume session, which opens Training', async ({ home, page }) => {
      await expect(home.resumeButton).toBeHidden();
      await startSingleDrillSession(home, 'White one');

      await home.resumeButton.click();

      await expect(page).toHaveURL(/\/training$/);
      await expect(home.resumeButton).toBeHidden();
    });

    test('warns before replacing it, and keeps it on Cancel', async ({ home, page }) => {
      await startSingleDrillSession(home, 'White one');

      await home.trainButton('Black two').click();
      await home.startPopover.getByRole('button', { name: 'Start' }).click();

      const warning = page.getByRole('alertdialog', { name: 'Start a new session?' });
      await expect(warning).toContainText('0 of 1 drills done');
      await expect(warning).toContainText('Your saved session will be discarded');
      await expect(warning).toContainText('Only one session is saved at a time.');

      await warning.getByRole('button', { name: 'Cancel' }).click();
      await expect(warning).toBeHidden();
      await expect(page).toHaveURL(/\/$/);
      await expect(home.resumeButton).toBeVisible();
    });

    test('replaces it on Start new', async ({ home, page }) => {
      const warning = page.getByRole('alertdialog', { name: 'Start a new session?' });
      await startSingleDrillSession(home, 'White one');

      await home.trainButton('Black two').click();
      await home.startPopover.getByRole('button', { name: 'Start' }).click();
      await warning.getByRole('button', { name: 'Start new' }).click();
      await expect(page).toHaveURL(/\/training$/);

      // The saved session is now the 2-drill one.
      await home.goHome();
      await home.trainButton('White one').click();
      await expect(warning).toContainText('0 of 2 drills done');
    });
  });

  test.describe('when starting fails', () => {
    test('stays Home with an error and saves no session when storage is full', async ({
      home,
      page,
    }) => {
      await fillStorage(page, 'session');
      await fillStorage(page, 'sessionDrills');

      await home.trainButton('White one').click();

      await expect(home.toastsOfTone('error')).toBeVisible();
      await expect(page).toHaveURL(/\/$/);
      await expect(home.resumeButton).toBeHidden();
    });

    test('stays Home with an error when the parser crashes', async ({ home, page }) => {
      await failPgnWorker(page, 'crash');

      await home.trainButton('White one').click();

      const toast = home.toast('The session could not be started');
      await expect(toast).toContainText('Something went wrong. Try again.');
      await expect(page).toHaveURL(/\/$/);
    });
  });
});
