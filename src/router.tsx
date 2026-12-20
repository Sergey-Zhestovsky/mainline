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
    /** The page End and Finish go back to. Set when a session starts. */
    returnTo?: string;
  }
}
