import type { Key } from '@lichess-org/chessground/types';
import { useCallback, useMemo } from 'react';

import {
  EAttemptPhase,
  EHintLevel,
  ELearnStep,
  type IAttempt,
  type TAttemptAction,
} from '@/core/training/types';
import { buildBoardView, EMoveResult, parseBoardMove } from '@/core/training/view';
import {
  ChessBoard,
  type IChessBoardArrow,
  type IChessBoardBadge,
  type TSquareMark,
} from '@/ui/ChessBoard/ChessBoard';
import { cn } from '@/utils/cn';

export interface IBoardProps {
  /** The attempt to show and play. */
  attempt: IAttempt;
  /** Called with each action the user takes on the board. */
  onAction: (action: TAttemptAction) => void;
  /** Classes added to the board's frame. */
  className?: string;
}

// The color of the last move's squares and the badge on its to-square.
const RESULT_KINDS = {
  [EMoveResult.Correct]: 'ok',
  [EMoveResult.Wrong]: 'bad',
} as const satisfies Record<EMoveResult, TSquareMark & IChessBoardBadge['kind']>;

/**
 * The training board: shows an attempt and turns the user's moves into its actions. After a wrong
 * move, a click anywhere on the board undoes it.
 */
export function Board({ attempt, onAction, className }: IBoardProps) {
  const view = useMemo(() => buildBoardView(attempt), [attempt]);
  // The learning step shows every move as an arrow in the learn color, without the hint's mark.
  const isLearning = attempt.learn?.step === ELearnStep.Learning;

  const marks = useMemo(() => {
    const squares = new Map<Key, TSquareMark>();

    if (view.result && view.lastMove) {
      const mark = RESULT_KINDS[view.result];
      for (const square of view.lastMove) squares.set(square, mark);
    }

    if (view.hint && !isLearning) squares.set(view.hint.from, 'hint');
    return squares.size > 0 ? squares : undefined;
  }, [view, isLearning]);

  const arrows = useMemo((): IChessBoardArrow[] | undefined => {
    if (view.hint?.level !== EHintLevel.Arrow) return undefined;
    return [{ from: view.hint.from, to: view.hint.to, brush: isLearning ? 'learn' : 'hint' }];
  }, [view, isLearning]);

  const badges = useMemo((): IChessBoardBadge[] | undefined => {
    if (!view.result || !view.lastMove) return undefined;
    return [{ square: view.lastMove[1], kind: RESULT_KINDS[view.result] }];
  }, [view]);

  const handleMove = useCallback(
    (from: Key, to: Key) => {
      const uci = parseBoardMove(attempt, from, to);
      if (uci) onAction({ type: 'userMove', uci });
    },
    [attempt, onAction],
  );

  const isWrong = attempt.phase === EAttemptPhase.Wrong;

  return (
    <div onClickCapture={isWrong ? () => onAction({ type: 'retry' }) : undefined}>
      <ChessBoard
        fen={view.fen}
        orientation={view.orientation}
        lastMove={view.lastMove ?? undefined}
        destinations={view.destinations}
        check={view.check ?? undefined}
        marks={marks}
        arrows={arrows}
        badges={badges}
        movableColor={view.movable ?? 'none'}
        onMove={handleMove}
        className={cn(isWrong && 'cursor-pointer', className)}
      />
    </div>
  );
}
