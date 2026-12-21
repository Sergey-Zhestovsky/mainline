import { createRouter } from '@tanstack/react-router';

import type { IChapterListQuery } from '@/components/ChapterTable/chapter-list';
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
    /**
     * Home's search, side filter and sort when a chapter was opened from it, so the Chapter page
     * can go back to the same list.
     */
    homeSearch?: Partial<IChapterListQuery>;
  }
}
