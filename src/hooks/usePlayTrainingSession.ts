import { useCallback, useEffect, useState } from 'react';

import { reduceSession } from '@/core/training/session';
import {
  EAttemptPhase,
  type ISession,
  type TSessionAction,
  type TSessionEvent,
} from '@/core/training/types';
import { ERepositoryErrorCode, type RepositoryError, toRepositoryError } from '@/data/errors';
import { sessionRepository } from '@/data/repositories';

import { useSettings } from './useSettings';

/** The session as played so far, and the way to play it. */
export interface IUsePlayTrainingSessionResult {
  /** The session as played so far. */
  session: ISession;
  /** Applies what the user asks of the session, such as a move or a hint. */
  dispatch: (action: TSessionAction) => void;
  /**
   * Why saves fail now. Null after a save that works. It stays the same object while saves keep
   * failing with the same code, so a change means saves started to fail, or fail in a new way.
   */
  saveError: RepositoryError | null;
  /** True when another tab played the session after this one loaded it. This tab stops saving. */
  isTakenOver: boolean;
}

/** Turns an action into an engine event, adding the random number the engine may need. */
const createEvent = (action: TSessionAction): TSessionEvent => {
  if (action.type === 'reply' || action.type === 'nextDrill' || action.type === 'skip') {
    return { ...action, random: Math.random() };
  }

  return action;
};

/**
 * Plays a saved session. Keeps its state, plays the app's moves after the reply delay, and saves
 * after every change, so the session can resume at the same move.
 *
 * `initial` is the session as it is saved now, such as the one the Training route loaded. When a
 * different one is passed, play switches to it.
 */
export function usePlayTrainingSession(initial: ISession): IUsePlayTrainingSessionResult {
  const { settings } = useSettings();
  const [session, setSession] = useState(initial);
  const [saveError, setSaveError] = useState<RepositoryError | null>(null);
  const [playedInitial, setPlayedInitial] = useState(initial);

  // A new session was passed in. Play it from the start and drop the old one's save error.
  if (initial !== playedInitial) {
    setPlayedInitial(initial);
    setSession(initial);
    setSaveError(null);
  }

  const dispatch = useCallback((action: TSessionAction) => {
    // The random number is drawn here, not in the updater, which React may call twice.
    const event = createEvent(action);
    setSession((current) => reduceSession(current, event));
  }, []);

  const attempt = session.currentAttempt;
  const replyDelayMs = settings.replyDelayMs;

  useEffect(() => {
    if (attempt?.phase !== EAttemptPhase.AppToMove) return;

    const timer = setTimeout(() => dispatch({ type: 'reply' }), replyDelayMs);
    return () => clearTimeout(timer);
  }, [attempt, replyDelayMs, dispatch]);

  useEffect(() => {
    // The session as given is saved already.
    if (session === initial) return;

    // Each save writes the whole state, so the next change retries a failed save.
    sessionRepository.save(session).then(
      () => setSaveError(null),
      (error: unknown) => {
        const failure = toRepositoryError(error);
        // Keep the error from the last failed save if this one failed the same way.
        setSaveError((current) => (current?.code === failure.code ? current : failure));
      },
    );
  }, [session, initial]);

  return {
    session,
    dispatch,
    saveError,
    isTakenOver: saveError?.code === ERepositoryErrorCode.SessionConflict,
  };
}
