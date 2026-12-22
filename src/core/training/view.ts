import { castlingSide, normalizeMove, type Position } from 'chessops/chess';
import { chessgroundDests } from 'chessops/compat';
import { makeFen } from 'chessops/fen';
import { makeSan } from 'chessops/san';
import { isNormal, type Move } from 'chessops/types';
import { parseUci } from 'chessops/util';

import {
  convertColorToSide,
  createPosition,
  formatUci,
  getMoveNumber,
  playUcis,
  splitUci,
} from '@/core/chess/chess';
import type { TPromotionRole } from '@/core/chess/types';

import {
  EAttemptPhase,
  ELearnStep,
  EMoveKind,
  EMoveResult,
  type IAttempt,
  type IBoardView,
  type IHintView,
  type ILastMove,
  type IMoveComment,
  type IMoveView,
  type ISession,
  type ISessionProgress,
} from './types';

/** The last move the board shows, with the position before it. */
interface IShownMove {
  move: Move;
  /** The position before the move. */
  position: Position;
}

/** Plays the attempt's moves from its start position, and then the extra ones given. */
const replayAttempt = (attempt: IAttempt, extra: readonly string[] = []) => {
  return playUcis(createPosition(attempt.startFen), [...attempt.played, ...extra]);
};

/**
 * Finds the last move the board shows: the wrong move while it is on the board, otherwise the last
 * move played. Returns null before the first move.
 */
const findShownMove = (attempt: IAttempt): IShownMove | null => {
  const wrongMove = attempt.phase === EAttemptPhase.Wrong ? attempt.wrongMove : null;
  const uci = wrongMove ?? attempt.played.at(-1);
  const move = uci ? parseUci(uci) : undefined;
  if (!move) return null;

  const before = wrongMove ? attempt.played : attempt.played.slice(0, -1);
  return { move, position: playUcis(createPosition(attempt.startFen), before) };
};

/**
 * Works out what the attempt's hint shows while the user is to move. Pass the position after the
 * moves played if it is already known. Otherwise the moves are played again.
 */
export const buildHintView = (attempt: IAttempt, current?: Position): IHintView | null => {
  const { hint } = attempt;
  if (attempt.phase !== EAttemptPhase.UserToMove || !hint) return null;

  const move = parseUci(hint.uci);
  if (!move || !isNormal(move)) return null;

  const position = current ?? replayAttempt(attempt);
  const piece = position.board.get(move.from);
  if (!piece) return null;

  const [from, to] = splitUci(hint.uci);
  const san = makeSan(position, normalizeMove(position, move));
  return { level: hint.level, from: from, to: to, piece: piece.role, san: san };
};

/**
 * Works out what the board shows for an attempt. A wrong move stays on the board until it is
 * undone, so the board matches what the user just did.
 */
export const buildBoardView = (attempt: IAttempt): IBoardView => {
  const wrongMove = attempt.phase === EAttemptPhase.Wrong && attempt.wrongMove;
  const position = replayAttempt(attempt, wrongMove ? [wrongMove] : []);
  const lastUci = wrongMove || attempt.played.at(-1);
  const isUserToMove = attempt.phase === EAttemptPhase.UserToMove;

  // The side that played the last move is the one not to move after it.
  const hasUserMovedLast = Boolean(lastUci) && convertColorToSide(position.turn) !== attempt.side;

  let result: EMoveResult | null = null;
  if (wrongMove) result = EMoveResult.Wrong;
  else if (hasUserMovedLast) result = EMoveResult.Correct;

  return {
    fen: makeFen(position.toSetup()),
    orientation: attempt.side,
    movable: isUserToMove ? attempt.side : null,
    destinations: isUserToMove ? chessgroundDests(position) : new Map(),
    lastMove: lastUci ? splitUci(lastUci) : null,
    result: result,
    check: position.isCheck() ? convertColorToSide(position.turn) : null,
    hint: buildHintView(attempt, position),
  };
};

/**
 * Names the move the board shows last: the wrong move while it is on the board, otherwise the last
 * move played. Returns null before the first move.
 */
export const buildLastMoveView = (attempt: IAttempt): IMoveView | null => {
  const shown = findShownMove(attempt);
  if (!shown) return null;

  const { move, position } = shown;
  return {
    side: convertColorToSide(position.turn),
    moveNumber: position.fullmoves,
    san: makeSan(position, normalizeMove(position, move)),
  };
};

/**
 * Describes the last move the board shows: the side that played it, and whether it took a piece,
 * castled or gave check. That is the wrong move while it is on the board, otherwise the last move
 * played. Returns null before the first move.
 */
export const describeLastMove = (attempt: IAttempt): ILastMove | null => {
  const shown = findShownMove(attempt);
  if (!shown) return null;

  const { move, position } = shown;
  const side = convertColorToSide(position.turn);
  const normalized = normalizeMove(position, move);
  const isCastle = castlingSide(position, normalized) !== undefined;

  // Chessops writes castling as the king taking its own rook, so that is not a capture.
  const isCapture =
    isNormal(normalized) &&
    !isCastle &&
    (position.board.has(normalized.to) ||
      (position.board.get(normalized.from)?.role === 'pawn' &&
        normalized.to === position.epSquare));

  position.play(normalized);

  let kind = EMoveKind.Quiet;
  if (position.isCheck()) kind = EMoveKind.Check;
  else if (isCastle) kind = EMoveKind.Castle;
  else if (isCapture) kind = EMoveKind.Capture;
  return { side, kind };
};

/**
 * Turns a move made on the board into the drill's UCI form, with castling as the king's two-square
 * move. A pawn reaching the last rank needs the piece it becomes. Returns null for an illegal move.
 */
export const parseBoardMove = (
  attempt: IAttempt,
  from: string,
  to: string,
  promotion?: TPromotionRole,
): string | null => {
  const move = parseUci(from + to);
  if (!move || !isNormal(move)) return null;

  const position = replayAttempt(attempt);

  // Add the piece after normalizing. Normalizing rewrites castling as a new move without it, and a
  // castling move would then pass as a promotion.
  const normalized = { ...normalizeMove(position, move), promotion: promotion };
  return position.isLegal(normalized) ? formatUci(position, normalized) : null;
};

/** Checks whether a board move takes a pawn to the last rank, so a piece must be picked. */
export const isPromotionMove = (attempt: IAttempt, from: string, to: string) => {
  return parseBoardMove(attempt, from, to, 'queen') !== null;
};

/** Works out where the session stands, or null once it is over. */
export const buildSessionProgress = (session: ISession): ISessionProgress | null => {
  const attempt = session.currentAttempt;
  if (!attempt) return null;

  const doneCount = session.tasks.filter((task) => task.done).length;
  const isCurrentDone = attempt.candidateTasks.some((id) => session.tasks[id]!.done);
  const drills = attempt.candidateTasks.map((id) => session.tasks[id]!.drill);
  const chapterIds = new Set(drills.map((drill) => drill.chapterId));
  const start = createPosition(attempt.startFen);
  const plyIndex =
    attempt.phase === EAttemptPhase.Complete ? attempt.played.length - 1 : attempt.played.length;
  const moveCounts = drills.map((drill) => getMoveNumber(start, drill.plies.length - 1));

  return {
    drillNumber: isCurrentDone ? doneCount : doneCount + 1,
    drillCount: session.tasks.length,
    lineCount: attempt.candidateTasks.length,
    chapterName: chapterIds.size === 1 ? drills[0]!.chapterName : null,
    side: attempt.side,
    moveNumber: getMoveNumber(start, plyIndex),
    minMoveCount: Math.min(...moveCounts),
    maxMoveCount: Math.max(...moveCounts),
  };
};

/**
 * Reads the author's comment on one move played. Candidates from different chapters may comment on
 * the same move differently. Then it isn't known which one applies, so none shows.
 */
const readMoveComment = (
  session: ISession,
  attempt: IAttempt,
  start: Position,
  plyIndex: number,
): IMoveComment | null => {
  const plies = attempt.candidateTasks.map((id) => session.tasks[id]!.drill.plies[plyIndex]!);
  const ply = plies[0]!;

  if (ply.comment === null) return null;
  if (plies.some((other) => other.comment !== ply.comment)) return null;

  return {
    side: ply.color,
    moveNumber: getMoveNumber(start, plyIndex),
    san: ply.san,
    text: ply.comment,
  };
};

/**
 * Finds the author's comments to show, oldest first. In a drill, it shows the comment on the app's
 * move just played. A comment on the user's own move is left out, because the app's reply replaces
 * it at once. In the learning step, it shows the comments on the last two moves.
 */
export const findMoveComments = (session: ISession): IMoveComment[] => {
  const attempt = session.currentAttempt;
  if (!attempt) return [];

  const lastIndex = attempt.played.length - 1;
  const isLearning = attempt.learn?.step === ELearnStep.Learning;
  const plyIndexes = isLearning ? [lastIndex - 1, lastIndex] : [lastIndex];
  const start = createPosition(attempt.startFen);

  return plyIndexes
    .filter((plyIndex) => plyIndex >= 0)
    .map((plyIndex) => readMoveComment(session, attempt, start, plyIndex))
    .filter((comment) => comment !== null)
    .filter((comment) => isLearning || comment.side !== attempt.side);
};
