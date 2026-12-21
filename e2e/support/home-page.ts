import { expect, type Locator, type Page } from '@playwright/test';

/** The labels of Home's sort options, in the order the menu lists them. */
export type TSortLabel = 'Name A–Z' | 'Name Z–A' | 'Newest first' | 'Oldest first';

/** The labels of Home's side filter. */
export type TSideFilterLabel = 'All' | 'White' | 'Black' | 'Both';

const SORT_LABEL = /^(Name A–Z|Name Z–A|Newest first|Oldest first)$/;

/** Home's page object. It finds parts by role and accessible name, as a user would. */
export class HomePage {
  readonly heading: Locator;
  readonly notifications: Locator;
  readonly emptyState: Locator;
  readonly noMatches: Locator;
  readonly countLine: Locator;
  readonly addChapterButton: Locator;
  readonly trainSelectedButton: Locator;
  readonly searchInput: Locator;
  readonly sideFilter: Locator;
  readonly sortButton: Locator;
  readonly selectAll: Locator;
  readonly rowNames: Locator;
  readonly viewSwitch: Locator;
  readonly cards: Locator;
  readonly resumeButton: Locator;
  readonly importDialog: Locator;
  readonly confirmDialog: Locator;
  readonly startPopover: Locator;
  readonly settingsPopover: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Chapters', level: 1 });
    this.notifications = page.getByRole('region', { name: 'Notifications' });
    this.emptyState = page.getByRole('heading', { name: 'Import Your First Chapter' });
    this.noMatches = page.getByRole('status').filter({ hasText: 'No chapters match' });
    this.countLine = page.getByText(/^\d+ chapters? · \d+ drills?$/);
    this.addChapterButton = page.getByRole('button', { name: 'Add chapter' });
    this.trainSelectedButton = page.getByRole('button', { name: /^Train selected/ });
    this.searchInput = page.getByRole('searchbox', { name: 'Search chapters' });
    this.sideFilter = page.getByRole('group', { name: 'Target side' });
    this.sortButton = page.getByRole('button', { name: SORT_LABEL });
    this.selectAll = page.getByRole('checkbox', { name: /^(Select|Deselect) all \d+$/ });
    this.rowNames = page.getByRole('rowheader');
    this.viewSwitch = page.getByRole('group', { name: 'View' });
    this.cards = page.getByRole('list', { name: 'Chapters' }).getByRole('listitem');
    this.resumeButton = page.getByRole('button', { name: 'Resume session' });
    this.importDialog = page.getByRole('dialog', { name: 'Import a PGN' });
    this.confirmDialog = page.getByRole('alertdialog');
    this.startPopover = page.getByRole('dialog', { name: 'Start a session' });
    this.settingsPopover = page.getByRole('dialog', { name: 'Settings' });
  }

  /** Opens Home, with search params such as `?side=white` if given, and waits for it. */
  async goto(search = '') {
    await this.page.goto(`/${search}`);
    await expect(this.heading).toBeVisible();
  }

  /** Reloads the page and waits for Home again. */
  async reload() {
    await this.page.reload();
    await expect(this.heading).toBeVisible();
  }

  /** Goes Home through the app name in the header. */
  async goHome() {
    await this.page.getByRole('link', { name: 'Mainline' }).click();
    await expect(this.heading).toBeVisible();
  }

  /** Finds a toast by its title. */
  toast(title: string | RegExp) {
    return this.notifications.getByRole('dialog', { name: title, exact: true });
  }

  /** Finds the toasts of one tone, whatever they say. */
  toastsOfTone(tone: 'success' | 'warning' | 'error') {
    return this.notifications.locator(`[role="dialog"][data-type="${tone}"]`);
  }

  /** Finds a side filter option. */
  sideOption(label: TSideFilterLabel) {
    return this.sideFilter.getByRole('button', { name: label, exact: true });
  }

  /** Finds an option of the table and card view switch. */
  viewOption(label: 'Table view' | 'Card view') {
    return this.viewSwitch.getByRole('button', { name: label, exact: true });
  }

  /** Finds a chapter's card by its exact name. */
  card(name: string) {
    return this.cards.filter({ has: this.page.getByRole('link', { name, exact: true }) });
  }

  /** Finds the checkbox that selects a chapter. */
  rowCheckbox(name: string) {
    return this.page.getByRole('checkbox', { name: `Select ${name}`, exact: true });
  }

  /** Finds the Train button on a chapter's row. */
  trainButton(name: string) {
    return this.page.getByRole('button', { name: `Train ${name}`, exact: true });
  }

  /** Finds the Learn button on a chapter's row. */
  learnButton(name: string) {
    return this.page.getByRole('button', { name: `Learn ${name}`, exact: true });
  }

  /** Finds a chapter's row by its exact name. */
  row(name: string) {
    return this.page
      .getByRole('row')
      .filter({ has: this.page.getByRole('rowheader', { name, exact: true }) });
  }

  /** Picks a sort in the Sort dropdown. */
  async sortBy(label: TSortLabel) {
    await this.sortButton.click();
    await this.page.getByRole('menuitem', { name: label }).click();
  }

  /** Opens a chapter's ⋯ menu and clicks one of its items. */
  async clickChapterMenuItem(name: string, item: 'Export PGN' | 'Delete chapter…') {
    await this.page.getByRole('button', { name: `More actions for ${name}`, exact: true }).click();
    await this.page.getByRole('menuitem', { name: item }).click();
  }

  /** Deletes a chapter through its menu and the confirmation. */
  async deleteChapter(name: string) {
    await this.clickChapterMenuItem(name, 'Delete chapter…');
    await this.confirmDialog.getByRole('button', { name: 'Delete chapter' }).click();
    await expect(this.row(name)).toHaveCount(0);
  }

  /** Opens the Backup menu and clicks one of its items. */
  async clickBackupMenuItem(item: 'Export backup' | 'Import backup') {
    await this.page.getByRole('button', { name: 'Backup', exact: true }).click();
    await this.page.getByRole('menuitem', { name: item }).click();
  }

  /** Opens the header's Settings dropdown. */
  async openSettings() {
    await this.page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(this.settingsPopover).toBeVisible();
  }
}
