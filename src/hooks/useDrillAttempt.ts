import { useCallback, useEffect, useState } from 'react';

import type { ESide, IDrill } from '@/core/pgn/types';
import { reduceAttempt, startAttempt } from '@/core/training/attempt';
import { EAttemptPhase, type IAttempt, type TAttemptEvent } from '@/core/training/types';

/** How long the app waits before it plays its move, unless told otherwise. */
export const DEFAULT_REPLY_DELAY_MS = 500;

interface IAttemptState {
  drill: IDrill;
  side: ESide;
  attempt: IAttempt;
}

/**
 * Runs one attempt at a drill: keeps its state, and plays the app's moves after the reply delay.
 * A new drill or side starts a new attempt.
 */
export function useDrillAttempt(drill: IDrill, side: ESide, replyDelayMs = DEFAULT_REPLY_DELAY_MS) {
  const [state, setState] = useState<IAttemptState>(() => {
    return { drill, side, attempt: startAttempt(drill, side) };
  });

  let { attempt } = state;

  // Starts over during render rather than in an effect, so the old attempt is never shown.
  if (state.drill !== drill || state.side !== side) {
    attempt = startAttempt(drill, side);
    setState({ drill, side, attempt });
  }

  const dispatch = useCallback((event: TAttemptEvent) => {
    setState((current) => ({ ...current, attempt: reduceAttempt(current.attempt, event) }));
  }, []);

  useEffect(() => {
    if (attempt.phase !== EAttemptPhase.AppToMove) return;

    const timer = setTimeout(() => dispatch({ type: 'reply' }), replyDelayMs);
    return () => clearTimeout(timer);
  }, [attempt, replyDelayMs, dispatch]);

  return { attempt, dispatch };
}
