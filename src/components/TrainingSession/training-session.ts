import { ESide } from '@/core/chess/types';
import type { IDrill } from '@/core/pgn/types';
import { isLearnDone } from '@/core/training/attempt';
import { LEARN_PRACTICE_RUNS } from '@/core/training/constants';
import {
  EAttemptPhase,
  EHintLevel,
  ELearnStep,
  type IAttempt,
  type IMoveView,
  type ISession,
  type ISessionProgress,
} from '@/core/training/types';
import { buildHintView, buildLastMoveView } from '@/core/training/view';
import { formatCount } from '@/utils/format-count';

/** The kind of message the status panel shows. It sets the alert's color and icon. */
export type TStatusTone = 'info' | 'success' | 'error' | 'hint' | 'learn';

/** What the status panel beside the board says. */
export interface IStatusView {
  tone: TStatusTone;
  title: string;
  text: string;
}

/** One move in the move list. A null `san` stands for the move about to be played. */
export interface IMoveCell {
  san: string | null;
  /** The last move played, which the list highlights. */
  isLast: boolean;
}

/** One numbered row of the move list: White's move and Black's. */
export interface IMoveRow {
  moveNumber: number;
  /** Null when the line starts with Black's move. */
  white: IMoveCell | null;
  /** Null until Black's move is played or due. */
  black: IMoveCell | null;
}

/** Names a side, such as "White". */
export const nameSide = (side: ESide) => (side === ESide.White ? 'White' : 'Black');

/** Writes a move with its number, as "6.Be3" for White and "6...e5" for Black. */
export const formatMove = ({ side, moveNumber, san }: IMoveView) => {
  return `${moveNumber}${side === ESide.White ? '.' : '...'}${san}`;
};

/** Finds the drill of the first candidate task. The candidates share every move played so far. */
export const getCurrentDrill = (session: ISession, attempt: IAttempt): IDrill => {
  return session.tasks[attempt.candidateTasks[0]!]!.drill;
};

/** Checks whether the drill being played is finished, learning included. */
export const isDrillDone = (attempt: IAttempt) => {
  return attempt.phase === EAttemptPhase.Complete && isLearnDone(attempt);
};

/** Checks whether a drill is being practiced and still has practice runs to go. */
export const isPracticing = (attempt: IAttempt) => {
  return attempt.learn?.step === ELearnStep.Practice && !isLearnDone(attempt);
};

/** Names the panel: the chapter when it is known, otherwise how many lines are still possible. */
export const nameDrill = (progress: ISessionProgress) => {
  return progress.chapterName ?? `${progress.lineCount} lines possible`;
};

/** Says how far into the line the user is, such as "Move 6 of 11" or "Move 6 of 9–14". */
export const describeMoveProgress = (progress: ISessionProgress) => {
  const { moveNumber, minMoveCount, maxMoveCount } = progress;
  const total =
    minMoveCount === maxMoveCount ? `${maxMoveCount}` : `${minMoveCount}–${maxMoveCount}`;

  return `Move ${moveNumber} of ${total}`;
};

/** Names the step of a drill being learned, such as "Practice 2 of 3". Null in a normal drill. */
export const describeLearnStep = ({ learn, phase }: IAttempt) => {
  if (!learn) return null;
  if (learn.step === ELearnStep.Learning) return 'Learning step';

  // A completed run is already counted, so the run in play is the next one.
  const run = phase === EAttemptPhase.Complete ? learn.completedRuns : learn.completedRuns + 1;
  return `Practice ${Math.min(run, LEARN_PRACTICE_RUNS)} of ${LEARN_PRACTICE_RUNS}`;
};

/** Words the message at the end of a drill, or of a learning step or practice run. */
const describeCompleteStatus = (session: ISession, attempt: IAttempt): IStatusView => {
  const runs = LEARN_PRACTICE_RUNS;
  const { learn } = attempt;

  if (learn?.step === ELearnStep.Learning) {
    return {
      tone: 'learn',
      title: 'Learning step done',
      text: `Now play the line from memory ${runs} times.`,
    };
  }

  if (learn && !isLearnDone(attempt)) {
    const left = runs - learn.completedRuns;
    return {
      tone: 'learn',
      title: `Practice ${learn.completedRuns} of ${runs} done`,
      text: `${left === 1 ? 'One more run' : `${left} more runs`} to go.`,
    };
  }

  const leftCount = session.tasks.filter((task) => !task.done).length;

  if (leftCount === 0) {
    return {
      tone: 'success',
      title: 'Session complete',
      text: `All ${formatCount(session.tasks.length, 'drill')} done.`,
    };
  }

  return {
    tone: 'success',
    title: 'Drill complete',
    text: `${formatCount(leftCount, 'drill')} left in this session.`,
  };
};

/**
 * Words what the status panel says about the attempt: what the user is to do now, or how their
 * last move went.
 */
export const describeStatus = (session: ISession, attempt: IAttempt): IStatusView => {
  const { learn, phase } = attempt;
  const isLearning = learn?.step === ELearnStep.Learning;
  const lastMove = buildLastMoveView(attempt);

  if (phase === EAttemptPhase.Wrong && lastMove) {
    return {
      tone: 'error',
      title: 'Wrong move',
      text: `${formatMove(lastMove)} is not in this line.`,
    };
  }

  if (phase === EAttemptPhase.Complete) return describeCompleteStatus(session, attempt);

  if (isLearning) {
    return {
      tone: 'learn',
      title: 'Learning step',
      text: `Play the arrow move. Every move of yours is shown; then you practice the line ${LEARN_PRACTICE_RUNS} times.`,
    };
  }

  const hint = buildHintView(attempt);

  if (hint?.level === EHintLevel.Piece) {
    return {
      tone: 'hint',
      title: 'Hint',
      text: `Move the ${hint.piece} on ${hint.from}. Click Hint again to see the full move.`,
    };
  }

  if (hint) return { tone: 'hint', title: 'Hint', text: `Play ${hint.san}.` };

  if (phase === EAttemptPhase.AppToMove) {
    if (lastMove?.side === attempt.side) {
      return { tone: 'success', title: 'Correct', text: `${formatMove(lastMove)}.` };
    }

    const appSide = attempt.side === ESide.White ? ESide.Black : ESide.White;
    return { tone: 'info', title: 'Opponent’s move', text: `${nameSide(appSide)} to play.` };
  }

  if (learn) {
    return {
      tone: 'learn',
      title: describeLearnStep(attempt)!,
      text: 'Play the line from memory. Wrong moves and hints don’t reset the count.',
    };
  }

  return { tone: 'info', title: 'Your move', text: `${nameSide(attempt.side)} to play.` };
};

/**
 * Lays the moves played out in numbered rows, as the move list shows them. When the user is to
 * move, a placeholder marks the move to come. The start position's FEN gives the first move's
 * number and whose move it is.
 */
export const buildMoveRows = (startFen: string, sans: string[], isPending: boolean) => {
  const fields = startFen.split(' ');
  const firstNumber = Number(fields[5]) || 1;
  const offset = fields[1] === 'b' ? 1 : 0;
  const rows: IMoveRow[] = [];

  const cells: IMoveCell[] = sans.map((san, index) => {
    return { san: san, isLast: index === sans.length - 1 };
  });

  if (isPending) cells.push({ san: null, isLast: false });

  cells.forEach((cell, index) => {
    const slot = index + offset;
    const rowIndex = Math.floor(slot / 2);
    const row = rows[rowIndex] ?? { moveNumber: firstNumber + rowIndex, white: null, black: null };
    rows[rowIndex] = row;

    if (slot % 2 === 0) row.white = cell;
    else row.black = cell;
  });

  return rows;
};
