import { useCallback, useEffect, useState } from 'react';

import { reduceSession } from '@/core/training/session';
import {
  EAttemptPhase,
  type ISession,
  type TSessionAction,
  type TSessionEvent,
} from '@/core/training/types';
import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { sessionRepository } from '@/data/repositories';

import { useSettings } from './useSettings';

/** What usePlayTrainingSession gives: the session as played so far, and how to play it. */
export interface IUsePlayTrainingSessionResult {
  /** The session as played so far. */
  session: ISession;
  /** Applies what the user asks of the session, such as a move or a hint. */
  dispatch: (action: TSessionAction) => void;
  /** Why the last save failed; null while saving works. */
  saveError: RepositoryError | null;
  /** Another tab played the session since this one loaded it: this tab no longer saves it. */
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
 * Plays a saved session: keeps its state, plays the app's moves after the reply delay, and saves
 * after every change, so it can be resumed at the same move.
 *
 * `initial` is the session as it is saved now, such as the one the Training route loaded. When a
 * different one is passed, play switches to it.
 */
export function usePlayTrainingSession(initial: ISession): IUsePlayTrainingSessionResult {
  const { settings } = useSettings();
  const [session, setSession] = useState(initial);
  const [saveError, setSaveError] = useState<RepositoryError | null>(null);
  const [playedInitial, setPlayedInitial] = useState(initial);

  // A new session was passed in: play it from the start, and drop the old one's save error.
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

    // FIXME: Handle save errors properly. Each save writes the whole state, so the next move retries
    // a failed save, and reloading the page would drop the moves not saved yet.
    // - StorageFull: show the "Storage is full" toast with Close and Export backup.
    // - Unavailable: show the full "Site storage is blocked" page with Reload.
    // - SessionConflict: keep isTakenOver, which shows "Session open in another tab".
    // - Any other code: show a short error toast.
    // Show a toast once when saves start to fail, not on every move, and clear saveError after
    // the next save that works.
    sessionRepository.save(session).catch((error: unknown) => {
      setSaveError(error instanceof RepositoryError ? error : null);
    });
  }, [session, initial]);

  return {
    session,
    dispatch,
    saveError,
    isTakenOver: saveError?.code === ERepositoryErrorCode.SessionConflict,
  };
}
