import type { ESide } from '@/core/chess/types';

import { LEARN_PRACTICE_RUNS } from './constants';
import {
  EAttemptPhase,
  EHintLevel,
  ELearnStep,
  type IAttempt,
  type IHint,
  type ILearnProgress,
  type TAttemptEvent,
  type TCandidateLines,
} from './types';
import { pickItem } from './utils';

/** Reads a candidate's move after the given number of plies, or undefined after its last move. */
const getNextUci = (lines: TCandidateLines, taskId: number, plyCount: number) => {
  return lines.get(taskId)?.[plyCount]?.uci;
};

/** Works out whose turn it is after the moves played. The candidates share them, so one will do. */
const findNextPhase = (lines: TCandidateLines, taskId: number, side: ESide, plyCount: number) => {
  const ply = lines.get(taskId)?.[plyCount];
  if (!ply) return EAttemptPhase.Complete;
  return ply.color === side ? EAttemptPhase.UserToMove : EAttemptPhase.AppToMove;
};

/**
 * Gives the arrow for the user's next move in the learning step, which shows every user move in
 * advance. Returns null outside the learning step, where a hint waits for a click.
 */
const showLearningArrow = (
  lines: TCandidateLines,
  candidateTasks: number[],
  phase: EAttemptPhase,
  played: readonly string[],
  learn: ILearnProgress | null,
): IHint | null => {
  if (learn?.step !== ELearnStep.Learning || phase !== EAttemptPhase.UserToMove) return null;

  const uci = getNextUci(lines, candidateTasks[0]!, played.length);
  return uci ? { level: EHintLevel.Arrow, uci: uci } : null;
};

/**
 * Tells whether the attempt is done with learning. It is when its drill was practiced often enough,
 * or when it isn't being learned at all.
 */
export const isLearnDone = ({ learn }: IAttempt) => {
  return (
    !learn || (learn.step === ELearnStep.Practice && learn.completedRuns >= LEARN_PRACTICE_RUNS)
  );
};

/**
 * Plays a move that the given candidates share. When a candidate's line ends with it, the attempt
 * completes with the first such candidate, and the longer lines drop out.
 */
const playMove = (
  attempt: IAttempt,
  lines: TCandidateLines,
  uci: string,
  candidateTasks: number[],
): IAttempt => {
  const played = [...attempt.played, uci];
  // A candidate with no move after this one ends the attempt.
  const ended = candidateTasks.find((id) => getNextUci(lines, id, played.length) === undefined);

  if (ended !== undefined) {
    const { learn } = attempt;
    const isPractice = learn?.step === ELearnStep.Practice;

    return {
      ...attempt,
      candidateTasks: candidateTasks,
      completedTask: ended,
      played: played,
      phase: EAttemptPhase.Complete,
      hint: null,
      learn: isPractice ? { ...learn, completedRuns: learn.completedRuns + 1 } : learn,
    };
  }

  const phase = findNextPhase(lines, candidateTasks[0]!, attempt.side, played.length);
  return {
    ...attempt,
    candidateTasks: candidateTasks,
    played: played,
    phase: phase,
    hint: showLearningArrow(lines, candidateTasks, phase, played, attempt.learn),
  };
};

/** Tells whether an event is one the attempt handles, not the session. */
export const isAttemptEvent = (event: { type: string }): event is TAttemptEvent => {
  return (
    event.type === 'userMove' ||
    event.type === 'reply' ||
    event.type === 'retry' ||
    event.type === 'hint'
  );
};

/**
 * Starts an attempt that may complete any of the candidate tasks. They are all played from one
 * side and start from one position. A drill being learned has one candidate and its progress.
 */
export const startAttempt = (
  candidateTasks: number[],
  side: ESide,
  startFen: string,
  lines: TCandidateLines,
  learn: ILearnProgress | null = null,
): IAttempt => {
  const phase = findNextPhase(lines, candidateTasks[0]!, side, 0);

  return {
    side: side,
    startFen: startFen,
    candidateTasks: candidateTasks,
    completedTask: null,
    played: [],
    phase: phase,
    wrongMove: null,
    hint: showLearningArrow(lines, candidateTasks, phase, [], learn),
    learn: learn,
  };
};

/**
 * Applies an event to an attempt. A move is correct when it is the next move of any candidate.
 * The candidates that disagree drop out. An event that doesn't fit the phase changes nothing.
 */
export const reduceAttempt = (
  attempt: IAttempt,
  event: TAttemptEvent,
  lines: TCandidateLines,
): IAttempt => {
  const plyCount = attempt.played.length;

  switch (event.type) {
    case 'userMove': {
      if (attempt.phase !== EAttemptPhase.UserToMove) return attempt;

      const matchingTasks = attempt.candidateTasks.filter((id) => {
        return getNextUci(lines, id, plyCount) === event.uci;
      });

      // A wrong move keeps the hint. The board hides it while the wrong move is shown and shows it
      // again after Retry.
      if (matchingTasks.length === 0) {
        return { ...attempt, phase: EAttemptPhase.Wrong, wrongMove: event.uci };
      }

      return playMove(attempt, lines, event.uci, matchingTasks);
    }

    case 'reply': {
      if (attempt.phase !== EAttemptPhase.AppToMove) return attempt;

      const uci = getNextUci(lines, pickItem(attempt.candidateTasks, event.random), plyCount)!;
      const matchingTasks = attempt.candidateTasks.filter((id) => {
        return getNextUci(lines, id, plyCount) === uci;
      });

      return playMove(attempt, lines, uci, matchingTasks);
    }

    case 'retry': {
      if (attempt.phase !== EAttemptPhase.Wrong) return attempt;
      return { ...attempt, phase: EAttemptPhase.UserToMove, wrongMove: null };
    }

    case 'hint': {
      if (attempt.phase !== EAttemptPhase.UserToMove) return attempt;
      if (attempt.hint?.level === EHintLevel.Arrow) return attempt;
      if (attempt.hint) return { ...attempt, hint: { ...attempt.hint, level: EHintLevel.Arrow } };

      // Candidates may differ on the user's move. The first one's is as good an answer as any.
      const uci = getNextUci(lines, attempt.candidateTasks[0]!, plyCount)!;
      return { ...attempt, hint: { level: EHintLevel.Piece, uci: uci } };
    }
  }
};
