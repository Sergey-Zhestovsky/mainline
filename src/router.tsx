import { createRouter } from '@tanstack/react-router';

import { ErrorPage } from '@/components/ErrorPage/ErrorPage';

import { routeTree } from './routeTree.gen';

export const router = createRouter({
  routeTree,
  // Routes don't inherit their parent's errorComponent, so every route gets this one.
  defaultErrorComponent: ErrorPage,
  defaultPreload: 'intent',
  scrollRestoration: true,
});

declare module '@tanstack/react-router' {
  // eslint-disable-next-line @typescript-eslint/naming-convention
  interface Register {
    router: typeof router;
  }

  // eslint-disable-next-line @typescript-eslint/naming-convention
  interface HistoryState {
    /** Set when a session starts: the page End and Finish go back to. */
    returnTo?: string;
  }
}
