import type { Key } from '@lichess-org/chessground/types';
import { useCallback, useMemo } from 'react';

import { EAttemptPhase, type IAttempt, type TAttemptAction } from '@/core/training/types';
import { buildBoardView, EMoveResult, parseBoardMove } from '@/core/training/view';
import { ChessBoard, type IChessBoardBadge, type TSquareMark } from '@/ui/ChessBoard/ChessBoard';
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
 * The training board: shows an attempt and turns the user's moves into its actions. After a wrong move, a click anywhere on the board undoes it.
 */
export function Board({ attempt, onAction, className }: IBoardProps) {
  const view = useMemo(() => buildBoardView(attempt), [attempt]);

  const marks = useMemo(() => {
    if (!view.result || !view.lastMove) return undefined;

    const mark = RESULT_KINDS[view.result];
    return new Map<Key, TSquareMark>(view.lastMove.map((square) => [square, mark]));
  }, [view]);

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
        badges={badges}
        movableColor={view.movable ?? 'none'}
        onMove={handleMove}
        className={cn(isWrong && 'cursor-pointer', className)}
      />
    </div>
  );
}
