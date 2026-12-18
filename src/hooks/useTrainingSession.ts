import { useCallback, useEffect, useState } from 'react';

import { reduceSession, startSession } from '@/core/training/session';
import {
  EAttemptPhase,
  type ISession,
  type ISessionStartInput,
  type TSessionAction,
  type TSessionEvent,
} from '@/core/training/types';

/** How long the app waits before it plays its move, unless told otherwise. */
export const DEFAULT_REPLY_DELAY_MS = 500;

interface ISessionHolder {
  input: ISessionStartInput;
  session: ISession;
}

/** Turns an action into an engine event, adding the random number the engine may need. */
const createEvent = (action: TSessionAction): TSessionEvent => {
  if (action.type === 'reply' || action.type === 'nextDrill' || action.type === 'skip') {
    return { ...action, random: Math.random() };
  }

  return action;
};

/**
 * Runs a training session: keeps its state, and plays the app's moves after the reply delay.
 * A new input starts a new session, so keep it the same between renders (memoise it).
 */
export function useTrainingSession(
  input: ISessionStartInput,
  replyDelayMs = DEFAULT_REPLY_DELAY_MS,
) {
  const [holder, setHolder] = useState<ISessionHolder>(() => {
    return { input, session: startSession(input, Math.random) };
  });

  let { session } = holder;

  // Starts over during render rather than in an effect, so the old session is never shown.
  if (holder.input !== input) {
    session = startSession(input, Math.random);
    setHolder({ input, session });
  }

  const dispatch = useCallback((action: TSessionAction) => {
    // The random number is drawn here, not in the updater, which React may call twice.
    const event = createEvent(action);
    setHolder((current) => ({ ...current, session: reduceSession(current.session, event) }));
  }, []);

  const attempt = session.currentAttempt;

  useEffect(() => {
    if (attempt?.phase !== EAttemptPhase.AppToMove) return;

    const timer = setTimeout(() => dispatch({ type: 'reply' }), replyDelayMs);
    return () => clearTimeout(timer);
  }, [attempt, replyDelayMs, dispatch]);

  return { session, dispatch };
}
