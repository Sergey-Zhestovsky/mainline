import { useNavigate, useRouter } from '@tanstack/react-router';
import { liveQuery } from 'dexie';

import { startSession } from '@/core/training/session';
import type { ISessionStartInput } from '@/core/training/types';
import { sessionRepository } from '@/data/repositories';

/** The actions that start and end the saved session. */
export interface IUseTrainingSessionResult {
  /**
   * Starts a new session, replacing any saved one, and opens Training. End and Finish will come
   * back to the current page. Rejects, and stays on the page, if the session can't be saved.
   */
  start: (input: ISessionStartInput) => Promise<void>;
  /** Deletes the saved session and goes back to the page it was started from, or Home. */
  end: () => Promise<void>;
}

/** Where End and Finish go when the page the session started from is unknown. */
const HOME_PATH = '/';

/** Checks that a path stays inside the app. It must start with one slash, not "//other-site". */
const isAppPath = (path: unknown): path is string => {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//');
};

/**
 * Waits until a live read of the saved session finds none. Live views of the session, such as the
 * header's Resume session, read it again after it is cleared. A page shown before they catch up
 * would still offer the session that was just ended.
 */
const waitForClearedSession = () => {
  return new Promise<void>((resolve) => {
    const subscription = liveQuery(() => sessionRepository.readProgress()).subscribe({
      next: (progress) => {
        if (progress !== null) return;
        subscription.unsubscribe();
        resolve();
      },
      // A failed read can't hold up leaving the page.
      error: () => resolve(),
    });
  });
};

/**
 * Gives the actions that start and end a session. useSessionProgress tracks its progress, and
 * usePlayTrainingSession plays it.
 */
export function useTrainingSession(): IUseTrainingSessionResult {
  const navigate = useNavigate();
  const router = useRouter();

  const start = async (input: ISessionStartInput) => {
    await sessionRepository.start(startSession(input, Math.random));
    // Read here rather than subscribed to, so the hook doesn't re-render on every navigation.
    const returnTo = router.state.location.href;
    await navigate({ to: '/training', state: { returnTo } });
  };

  const end = async () => {
    await sessionRepository.clear();
    await waitForClearedSession();
    // Missing when the session was opened from a link or in a new tab.
    const returnTo = router.state.location.state.returnTo;
    await navigate({ href: isAppPath(returnTo) ? returnTo : HOME_PATH });
  };

  return { start, end };
}
