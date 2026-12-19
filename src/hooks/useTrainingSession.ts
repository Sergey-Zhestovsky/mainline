import { useNavigate, useRouter } from '@tanstack/react-router';

import { startSession } from '@/core/training/session';
import type { ISessionStartInput } from '@/core/training/types';
import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { sessionRepository } from '@/data/repositories';
import { useToast } from '@/ui/Toast/useToast';

/** The actions that start and end the saved session. */
export interface IUseTrainingSessionResult {
  /**
   * Starts a new session, replacing any saved one, and opens Training. End and Finish will come
   * back to the current page. If the session can't be saved, shows a toast and stays on the page.
   */
  start: (input: ISessionStartInput) => Promise<void>;
  /** Deletes the saved session and goes back to the page it was started from, or Home. */
  end: () => Promise<void>;
}

/** Where End and Finish go when the page the session started from is unknown. */
const HOME_PATH = '/';

/** Words why a session could not be saved, for the toast. */
const describeStartError = (error: unknown) => {
  if (error instanceof RepositoryError && error.code === ERepositoryErrorCode.StorageFull) {
    return 'Site storage is full.';
  }

  return 'Something went wrong. Try again.';
};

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
  const toast = useToast();

  const start = async (input: ISessionStartInput) => {
    try {
      await sessionRepository.start(startSession(input, Math.random));
    } catch (error) {
      toast.show({
        tone: 'error',
        title: 'The session could not be started',
        description: describeStartError(error),
      });

      return;
    }

    // Read here rather than subscribed to, so the hook doesn't re-render on every navigation.
    const returnTo = router.state.location.href;
    await navigate({ to: '/training', state: { returnTo } });
  };

  const end = async () => {
    await sessionRepository.clear();
    // Missing when the session was opened from a link or in a new tab.
    const returnTo = router.state.location.state.returnTo;
    await navigate({ href: isAppPath(returnTo) ? returnTo : HOME_PATH });
  };

  return { start, end };
}
