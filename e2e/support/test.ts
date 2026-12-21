import { test as base } from '@playwright/test';

import { ChapterPage } from './chapter-page';
import { installFaultHooks } from './faults';
import { HomePage } from './home-page';

/** The page objects every test gets. */
interface IPageFixtures {
  /** Home's page object, for a page that has the fault hooks installed. */
  home: HomePage;
  /** The Chapter page's object, for the same page. */
  chapter: ChapterPage;
}

/**
 * Playwright's test with the fault hooks installed before each page loads, and the page objects
 * of Home and the Chapter page.
 */
export const test = base.extend<IPageFixtures>({
  page: async ({ page }, use) => {
    await installFaultHooks(page);
    await use(page);
  },
  home: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  chapter: async ({ page }, use) => {
    await use(new ChapterPage(page));
  },
});

export { expect } from '@playwright/test';
