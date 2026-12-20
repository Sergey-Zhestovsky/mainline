import { createRouter } from '@tanstack/react-router';

import { PassErrorUp } from '@/components/ErrorPage/PassErrorUp';

import { routeTree } from './routeTree.gen';

export const router = createRouter({
  routeTree,
  defaultErrorComponent: PassErrorUp,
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
