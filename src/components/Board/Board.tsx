import type { Key } from '@lichess-org/chessground/types';
import { useCallback, useMemo, useRef, useState } from 'react';

import {
  EAttemptPhase,
  EHintLevel,
  ELearnStep,
  EMoveResult,
  type IAttempt,
  type TAttemptAction,
} from '@/core/training/types';
import { buildBoardView, isPromotionMove, parseBoardMove } from '@/core/training/view';
import { EAnimationSpeed } from '@/data/settings/settings.types';
import {
  ChessBoard,
  type IChessBoardArrow,
  type IChessBoardBadge,
  type TPromotionRole,
  type TSquareMark,
} from '@/ui/ChessBoard/ChessBoard';
import { cn } from '@/utils/cn';

import { useBoardSounds } from './useBoardSounds';

export interface IBoardProps {
  /** The attempt to show and play. */
  attempt: IAttempt;
  /** Called with each action the user takes on the board. */
  onAction: (action: TAttemptAction) => void;
  /** Shows the attempt without letting the user move or undo a wrong move. */
  isLocked?: boolean;
  /** How fast pieces move. Defaults to normal. */
  animationSpeed?: EAnimationSpeed;
  /** Shows dots on the squares a picked-up piece may go to. Defaults to true. */
  showMoveHints?: boolean;
  /** Plays a sound for each move, a wrong move and a finished drill. Defaults to false. */
  playSounds?: boolean;
  /** Classes added to the board's frame. */
  className?: string;
}

/** A pawn move to the last rank, waiting for the piece it becomes. */
interface IPendingPromotion {
  /** The attempt it was made in. A new attempt drops it. */
  attempt: IAttempt;
  from: Key;
  to: Key;
}

/** The color of the last move's squares and the badge on its to-square. */
const RESULT_KINDS = {
  [EMoveResult.Correct]: 'ok',
  [EMoveResult.Wrong]: 'bad',
} as const satisfies Record<EMoveResult, TSquareMark & IChessBoardBadge['kind']>;

/** How long a piece takes to slide to its square at each speed, in ms. */
const ANIMATION_MS: Record<EAnimationSpeed, number> = {
  [EAnimationSpeed.Off]: 0,
  [EAnimationSpeed.Normal]: 200,
  [EAnimationSpeed.Fast]: 100,
};

/**
 * Renders the training board. It shows an attempt and turns the user's moves into its actions.
 * After a wrong move, a click anywhere on the board undoes it.
 */
export function Board({
  attempt,
  onAction,
  isLocked = false,
  animationSpeed = EAnimationSpeed.Normal,
  showMoveHints = true,
  playSounds = false,
  className,
}: IBoardProps) {
  useBoardSounds(attempt, playSounds && !isLocked);

  const view = useMemo(() => buildBoardView(attempt), [attempt]);
  const [promotion, setPromotion] = useState<IPendingPromotion | null>(null);
  const pendingPromotion = promotion?.attempt === attempt ? promotion : null;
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
      if (isPromotionMove(attempt, from, to)) {
        setPromotion({ attempt, from, to });
        return;
      }

      const uci = parseBoardMove(attempt, from, to);
      if (uci) onAction({ type: 'userMove', uci });
    },
    [attempt, onAction],
  );

  const handlePromote = useCallback(
    (role: TPromotionRole | null) => {
      setPromotion(null);
      if (!role || !pendingPromotion) return;

      const uci = parseBoardMove(attempt, pendingPromotion.from, pendingPromotion.to, role);
      if (uci) onAction({ type: 'userMove', uci });
    },
    [attempt, pendingPromotion, onAction],
  );

  // A move made by clicking squares lands when the press starts, so the click that ends the same
  // press would undo it at once. Only a click whose press started on the attempt shown now counts.
  const pressedAttemptRef = useRef<IAttempt | null>(null);
  const isWrong = !isLocked && attempt.phase === EAttemptPhase.Wrong;

  return (
    <div
      onPointerDownCapture={() => {
        pressedAttemptRef.current = attempt;
      }}
      onClickCapture={() => {
        if (isWrong && pressedAttemptRef.current === attempt) onAction({ type: 'retry' });
      }}
    >
      <ChessBoard
        fen={view.fen}
        orientation={view.orientation}
        lastMove={view.lastMove ?? undefined}
        destinations={view.destinations}
        showDestinations={showMoveHints}
        animationMs={ANIMATION_MS[animationSpeed]}
        check={view.check ?? undefined}
        marks={marks}
        arrows={arrows}
        badges={badges}
        movableColor={isLocked ? 'none' : (view.movable ?? 'none')}
        onMove={handleMove}
        promotion={
          pendingPromotion && view.movable
            ? { square: pendingPromotion.to, color: view.movable }
            : undefined
        }
        onPromote={handlePromote}
        className={cn(isWrong && 'cursor-pointer', className)}
      />
    </div>
  );
}
