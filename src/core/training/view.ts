import { castlingSide, normalizeMove, type Position } from 'chessops/chess';
import { chessgroundDests } from 'chessops/compat';
import { makeFen } from 'chessops/fen';
import { makeSan } from 'chessops/san';
import { isNormal, type Role, type SquareName } from 'chessops/types';
import { parseUci } from 'chessops/util';

import { convertColorToSide, createPosition, formatUci, playUcis } from '@/core/chess/chess';
import type { ESide } from '@/core/pgn/types';

import {
  EAttemptPhase,
  type EHintLevel,
  ELearnStep,
  type IAttempt,
  type ISession,
  type TPromotionRole,
} from './types';

/** What a move does, as far as its sound goes. */
export enum EMoveKind {
  Quiet = 'quiet',
  Capture = 'capture',
  Castle = 'castle',
  /** Gives check. It wins over capture and castling. */
  Check = 'check',
}

/** The last move on the board: who played it and what it did. */
export interface ILastMove {
  side: ESide;
  kind: EMoveKind;
}

export enum EMoveResult {
  Correct = 'correct',
  Wrong = 'wrong',
}

/** What the board shows for an attempt. */
export interface IBoardView {
  fen: string;
  /** The user's side is at the bottom. */
  orientation: ESide;
  /** The side whose pieces may move. Null locks the board. */
  movable: ESide | null;
  /** Where each piece may go. Empty when the board is locked. */
  destinations: Map<SquareName, SquareName[]>;
  lastMove: [SquareName, SquareName] | null;
  /** How the last move went, when the user played it. */
  result: EMoveResult | null;
  /** The side in check. */
  check: ESide | null;
  /** The hint on the user's next move, while the user is to move. */
  hint: IHintView | null;
}

/** What a hint shows: the piece's square, or the whole move, and the words for them. */
export interface IHintView {
  level: EHintLevel;
  /** The square of the piece to move. Castling moves the king. */
  from: SquareName;
  /** Where the piece goes. For castling, the king's square. */
  to: SquareName;
  /** The piece's name, such as "knight", for "Move the knight". */
  piece: Role;
  /** The move as written in the move list, such as "Nf3" or "O-O", for "Play Nf3". */
  san: string;
}

/** Where the session stands, for a line such as "Drill 3 of 12". */
export interface ISessionProgress {
  /** The task being played, counted from 1. */
  drillNumber: number;
  /** The number of tasks in the session. */
  drillCount: number;
  /** The candidate tasks still matching the moves played. */
  lineCount: number;
  /** The chapter, when every candidate comes from the same one. */
  chapterName: string | null;
  /** The side the user plays. */
  side: ESide;
  /** The number of the move being played, as in the move list. The last one once complete. */
  moveNumber: number;
  /** The number of the last move of the shortest candidate line. */
  minMoveCount: number;
  /** The number of the last move of the longest candidate line. Equals the minimum for one line. */
  maxMoveCount: number;
}

/** One move with its number, for text such as "6...e5". */
export interface IMoveView {
  /** The side that played the move. */
  side: ESide;
  /** The move's number, as in the move list. */
  moveNumber: number;
  /** The move as written in the move list, such as "Be3". */
  san: string;
}

/** The author's comment on a move, with the move it belongs to, for a line such as "White · 6.Be3". */
export interface IMoveComment extends IMoveView {
  /** The comment itself. */
  text: string;
}

/** Splits a UCI move into its from and to squares. */
const splitUci = (uci: string): [SquareName, SquareName] => {
  return [uci.slice(0, 2) as SquareName, uci.slice(2, 4) as SquareName];
};

/**
 * Numbers a ply as the move list does, counting on from the start position's move number. A line
 * that starts with Black's move counts as if White's move came before it. Pass the start position
 * when it is already set up, since a FEN is set up again on every call.
 */
const getMoveNumber = (start: Position | string, plyIndex: number) => {
  const { turn, fullmoves } = typeof start === 'string' ? createPosition(start) : start;
  const offset = turn === 'black' ? 1 : 0;
  return fullmoves + Math.floor((plyIndex + offset) / 2);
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

  const position = current ?? playUcis(createPosition(attempt.startFen), attempt.played);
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
  const start = createPosition(attempt.startFen);
  const position = playUcis(start, wrongMove ? [...attempt.played, wrongMove] : attempt.played);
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
  const wrongMove = attempt.phase === EAttemptPhase.Wrong ? attempt.wrongMove : null;
  const uci = wrongMove ?? attempt.played.at(-1);
  const move = uci ? parseUci(uci) : undefined;
  if (!move) return null;

  const start = createPosition(attempt.startFen);
  const before = wrongMove ? attempt.played : attempt.played.slice(0, -1);
  const position = playUcis(start, before);

  return {
    side: convertColorToSide(position.turn),
    moveNumber: getMoveNumber(start, before.length),
    san: makeSan(position, normalizeMove(position, move)),
  };
};

/**
 * Describes the last move the board shows: the side that played it, and whether it took a piece,
 * castled or gave check. That is the wrong move while it is on the board, otherwise the last move
 * played. Returns null before the first move.
 */
export const describeLastMove = (attempt: IAttempt): ILastMove | null => {
  const wrongMove = attempt.phase === EAttemptPhase.Wrong ? attempt.wrongMove : null;
  const uci = wrongMove ?? attempt.played.at(-1);
  const move = uci ? parseUci(uci) : undefined;
  if (!move) return null;

  const before = wrongMove ? attempt.played : attempt.played.slice(0, -1);
  const position = playUcis(createPosition(attempt.startFen), before);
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

  const position = playUcis(createPosition(attempt.startFen), attempt.played);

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
