import type { Key } from '@lichess-org/chessground/types';
import { useCallback, useMemo } from 'react';

import { EAttemptPhase, type IAttempt, type TAttemptEvent } from '@/core/training/types';
import { buildBoardView, EMoveResult, parseBoardMove } from '@/core/training/view';
import { ChessBoard, type IChessBoardBadge, type TSquareMark } from '@/ui/ChessBoard/ChessBoard';

export interface IBoardProps {
  /** The attempt to show and play. */
  attempt: IAttempt;
  /** Called with each event the user causes on the board. */
  onEvent: (event: TAttemptEvent) => void;
  /** Classes added to the board's frame. */
  className?: string;
}

// The color of the last move's squares and the badge on its to-square.
const RESULT_KINDS = {
  [EMoveResult.Correct]: 'ok',
  [EMoveResult.Wrong]: 'bad',
} as const satisfies Record<EMoveResult, TSquareMark & IChessBoardBadge['kind']>;

/**
 * The training board: shows an attempt at a drill and turns the user's moves into its events.
 * After a wrong move, a click anywhere on the board undoes it.
 */
export function Board({ attempt, onEvent, className }: IBoardProps) {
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
      if (uci) onEvent({ type: 'userMove', uci });
    },
    [attempt, onEvent],
  );

  const isWrong = attempt.phase === EAttemptPhase.Wrong;

  return (
    <div onClickCapture={isWrong ? () => onEvent({ type: 'retry' }) : undefined}>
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
        className={className}
      />
    </div>
  );
}
