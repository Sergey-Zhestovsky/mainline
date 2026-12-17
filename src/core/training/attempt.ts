import type { ESide, IDrill } from '@/core/pgn/types';

import { EAttemptPhase, type IAttempt, type TAttemptEvent } from './types';

/** Works out whose turn it is after the given moves, or that the drill is over. */
const findNextPhase = (drill: IDrill, side: ESide, played: readonly string[]) => {
  const next = drill.plies[played.length];
  if (!next) return EAttemptPhase.Complete;
  return next.color === side ? EAttemptPhase.UserToMove : EAttemptPhase.AppToMove;
};

/** Plays the drill's next move. */
const advance = (attempt: IAttempt): IAttempt => {
  const ply = attempt.drill.plies[attempt.played.length];
  if (!ply) return attempt;

  const played = [...attempt.played, ply.uci];
  return { ...attempt, played, phase: findNextPhase(attempt.drill, attempt.side, played) };
};

/** Starts an attempt at a drill. The app moves first when the drill starts with its side. */
export const startAttempt = (drill: IDrill, side: ESide): IAttempt => {
  return { drill, side, played: [], phase: findNextPhase(drill, side, []), wrongMove: null };
};

/** Applies an event to an attempt. An event that doesn't fit the phase leaves it unchanged. */
export const reduceAttempt = (attempt: IAttempt, event: TAttemptEvent): IAttempt => {
  switch (event.type) {
    case 'userMove': {
      if (attempt.phase !== EAttemptPhase.UserToMove) return attempt;

      if (event.uci !== attempt.drill.plies[attempt.played.length]?.uci) {
        return { ...attempt, phase: EAttemptPhase.Wrong, wrongMove: event.uci };
      }

      return advance(attempt);
    }

    case 'reply': {
      return attempt.phase === EAttemptPhase.AppToMove ? advance(attempt) : attempt;
    }

    case 'retry': {
      if (attempt.phase !== EAttemptPhase.Wrong) return attempt;
      return { ...attempt, phase: EAttemptPhase.UserToMove, wrongMove: null };
    }

    case 'restart': {
      return startAttempt(attempt.drill, attempt.side);
    }
  }
};
