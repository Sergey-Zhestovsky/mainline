import { useNavigate, useRouter } from '@tanstack/react-router';

import { startSession } from '@/core/training/session';
import type { ISessionStartInput } from '@/core/training/types';
import { sessionRepository } from '@/data/repositories';

/** The actions that start and end the saved session. */
export interface IUseTrainingSessionResult {
  /**
   * Starts a new session, replacing any saved one, and opens Training. End and Finish will come
   * back to the current page. Throws a RepositoryError if the session can't be saved.
   */
  start: (input: ISessionStartInput) => Promise<void>;
  /** Deletes the saved session and goes back to the page it was started from, or Home. */
  end: () => Promise<void>;
}

/** TODO: replace with "/". */
const HOME_PATH = '/chapters-test';

/** Checks that a path stays inside the app: it starts with one slash, not "//other-site". */
const isAppPath = (path: unknown): path is string => {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//');
};

/**
 * Gives the actions that start and end a session. Its progress is useSessionProgress's job, and
 * playing it is usePlayTrainingSession's job.
 */
export function useTrainingSession(): IUseTrainingSessionResult {
  const navigate = useNavigate();
  const router = useRouter();

  const start = async (input: ISessionStartInput) => {
    await sessionRepository.start(startSession(input, Math.random));
    // Read here rather than subscribed to, so the hook doesn't re-render on every navigation.
    const returnTo = router.state.location.href;
    // The board test page stands in for the Training page until that page is built.
    await navigate({ to: '/board-test', state: { returnTo } });
  };

  const end = async () => {
    await sessionRepository.clear();
    // Missing when the session was opened from a link or in a new tab.
    const returnTo = router.state.location.state.returnTo;
    await navigate({ href: isAppPath(returnTo) ? returnTo : HOME_PATH });
  };

  return { start, end };
}
