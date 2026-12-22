import { EAttemptPhase, EMoveKind, type IAttempt } from '@/core/training/types';
import { describeLastMove } from '@/core/training/view';
import { ESound } from '@/utils/sounds';

/** The sound of each kind of move. A quiet move sounds different for each side. */
const KIND_SOUNDS: Record<Exclude<EMoveKind, EMoveKind.Quiet>, ESound> = {
  [EMoveKind.Capture]: ESound.Capture,
  [EMoveKind.Castle]: ESound.Castle,
  [EMoveKind.Check]: ESound.Check,
};

/** Checks whether `next` is `prev` with one more move played. */
const isOneMoveOn = (prev: IAttempt, next: IAttempt) => {
  return (
    next.startFen === prev.startFen &&
    next.played.length === prev.played.length + 1 &&
    prev.played.every((uci, i) => next.played[i] === uci)
  );
};

/**
 * Picks the sounds for an attempt that changed from `prev` to `next`, to play one after another.
 * A move sounds first, then whether it was right: correct or incorrect for the user's move, and
 * the drill-done sound for the move that ends the drill. Retry, a hint or a new drill make no
 * sound.
 */
export const pickBoardSounds = (prev: IAttempt, next: IAttempt): ESound[] => {
  const isWrongMove = next.phase === EAttemptPhase.Wrong && prev.phase !== EAttemptPhase.Wrong;
  if (!isWrongMove && !isOneMoveOn(prev, next)) return [];

  const lastMove = describeLastMove(next);
  if (!lastMove) return [];

  const isUserMove = lastMove.side === next.side;
  let moveSound: ESound;
  if (lastMove.kind !== EMoveKind.Quiet) moveSound = KIND_SOUNDS[lastMove.kind];
  else moveSound = isUserMove ? ESound.MoveSelf : ESound.MoveOpponent;

  if (isWrongMove) return [moveSound, ESound.MoveIncorrect];
  if (next.phase === EAttemptPhase.Complete) return [moveSound, ESound.DrillDone];
  return isUserMove ? [moveSound, ESound.MoveCorrect] : [moveSound];
};
