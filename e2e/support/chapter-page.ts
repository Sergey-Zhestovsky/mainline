import { expect, type Locator, type Page } from '@playwright/test';

/** The Chapter page's object. It finds parts by role and accessible name, as a user would. */
export class ChapterPage {
  readonly heading: Locator;
  readonly metaLine: Locator;
  readonly backLink: Locator;
  readonly learnChapterButton: Locator;
  readonly trainChapterButton: Locator;
  readonly drills: Locator;
  readonly drillRows: Locator;
  readonly drillsError: Locator;
  readonly selectAll: Locator;
  readonly learnSelectedButton: Locator;
  readonly trainSelectedButton: Locator;
  readonly details: Locator;
  readonly editButton: Locator;
  readonly titleField: Locator;
  readonly pgnField: Locator;
  readonly sideGroup: Locator;
  readonly saveButton: Locator;
  readonly cancelButton: Locator;
  readonly notFoundHeading: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.metaLine = page.getByText(/^\d+ drills? · Added /);
    this.backLink = page.getByRole('link', { name: 'Chapters', exact: true });
    this.learnChapterButton = page.getByRole('button', { name: 'Learn chapter' });
    this.trainChapterButton = page.getByRole('button', { name: 'Train chapter' });
    this.drills = page.getByRole('region', { name: 'Drills' });
    this.drillRows = this.drills.getByRole('listitem');
    this.drillsError = this.drills.getByRole('alert');
    this.selectAll = this.drills.getByRole('checkbox', { name: /^(Select|Deselect) all \d+$/ });
    this.learnSelectedButton = this.drills.getByRole('button', { name: /^Learn selected/ });
    this.trainSelectedButton = this.drills.getByRole('button', { name: /^Train selected/ });
    this.details = page.getByRole('region', { name: 'Chapter details' });
    this.editButton = page.getByRole('button', { name: 'Edit', exact: true });
    this.titleField = this.details.getByRole('textbox', { name: 'Title' });
    this.pgnField = this.details.getByRole('textbox', { name: 'PGN' });
    this.sideGroup = this.details.getByRole('group', { name: 'Target side' });
    this.saveButton = this.details.getByRole('button', { name: 'Save', exact: true });
    this.cancelButton = this.details.getByRole('button', { name: 'Cancel', exact: true });
    this.notFoundHeading = page.getByRole('heading', { name: 'Page not found' });
  }

  /** Opens a chapter by clicking its name on Home, as a user does, and waits for its page. */
  async open(name: string) {
    await this.page.getByRole('link', { name, exact: true }).click();
    await expect(this.heading).toHaveText(name);
  }

  /** Finds a drill's row by its name, such as "1.e4 c5 2.c3". */
  drillRow(name: string) {
    return this.drillRows.filter({ has: this.drillCheckbox(name) });
  }

  /** Finds the checkbox that selects a drill. */
  drillCheckbox(name: string) {
    return this.page.getByRole('checkbox', { name: `Select ${name}`, exact: true });
  }

  /** Finds the Train button on a drill's row. */
  drillTrainButton(name: string) {
    return this.page.getByRole('button', { name: `Train ${name}`, exact: true });
  }

  /** Finds the Learn button on a drill's row. */
  drillLearnButton(name: string) {
    return this.page.getByRole('button', { name: `Learn ${name}`, exact: true });
  }

  /** Opens a drill's ⋯ menu. */
  async openDrillMenu(name: string) {
    await this.page.getByRole('button', { name: `More actions for ${name}`, exact: true }).click();
  }

  /** Opens a drill's ⋯ menu and clicks one of its items. */
  async clickDrillMenuItem(name: string, item: 'Export PGN' | 'Delete drill…') {
    await this.openDrillMenu(name);
    await this.page.getByRole('menuitem', { name: item }).click();
  }

  /** Opens the chapter's ⋯ menu and clicks one of its items. */
  async clickChapterMenuItem(item: 'Export PGN' | 'Delete chapter…') {
    await this.page.getByRole('button', { name: 'More chapter actions' }).click();
    await this.page.getByRole('menuitem', { name: item }).click();
  }

  /** Deletes a drill through its menu and the confirmation. */
  async deleteDrill(name: string) {
    await this.clickDrillMenuItem(name, 'Delete drill…');
    await this.page
      .getByRole('alertdialog', { name: 'Delete this drill?' })
      .getByRole('button', { name: 'Delete drill' })
      .click();
  }

  /** Reloads the page and waits for the chapter again. */
  async reload() {
    await this.page.reload();
    await expect(this.heading).toBeVisible();
  }
}
