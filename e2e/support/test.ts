import { test as base } from '@playwright/test';

import { installFaultHooks } from './faults';
import { HomePage } from './home-page';

/** The fixtures every Home test gets. */
interface IHomeFixtures {
  /** Home's page object, for a page that has the fault hooks installed. */
  home: HomePage;
}

/**
 * Playwright's test with the fault hooks installed before each page loads, and Home's page
 * object.
 */
export const test = base.extend<IHomeFixtures>({
  page: async ({ page }, use) => {
    await installFaultHooks(page);
    await use(page);
  },
  home: async ({ page }, use) => {
    await use(new HomePage(page));
  },
});

export { expect } from '@playwright/test';
