import { normalizeMove } from 'chessops/chess';
import { chessgroundDests } from 'chessops/compat';
import { makeFen } from 'chessops/fen';
import type { SquareName } from 'chessops/types';
import { parseUci, squareRank } from 'chessops/util';

import { createPosition, formatUci, playUcis } from '@/core/chess/chess';
import { ESide } from '@/core/pgn/types';

import { EAttemptPhase, type IAttempt, type ISession } from './types';

export enum EMoveResult {
  Correct = 'correct',
  Wrong = 'wrong',
}

/** What the board shows for an attempt. */
export interface IBoardView {
  fen: string;
  /** The user's side is at the bottom. */
  orientation: ESide;
  /** The side whose pieces may move; null locks the board. */
  movable: ESide | null;
  /** Where each piece may go; empty when locked. */
  destinations: Map<SquareName, SquareName[]>;
  lastMove: [SquareName, SquareName] | null;
  /** How the last move went, when the user played it. */
  result: EMoveResult | null;
  /** The side in check. */
  check: ESide | null;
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
  /** The number of the move being played, as in the move list; the last one once complete. */
  moveNumber: number;
  /** The number of the last move of the shortest candidate line. */
  minMoveCount: number;
  /** The number of the last move of the longest candidate line. Equals the minimum for one line. */
  maxMoveCount: number;
}

/** The author's comment on a move, with the move it belongs to, for a line such as "White · 6.Be3". */
export interface IMoveComment {
  /** The side that played the move. */
  side: ESide;
  /** The move's number, as in the move list. */
  moveNumber: number;
  /** The move as written in the move list, such as "Be3". */
  san: string;
  /** The comment itself. */
  text: string;
}

const convertColorToSide = (color: 'white' | 'black') => {
  return color === 'white' ? ESide.White : ESide.Black;
};

/** Splits a UCI move into its from and to squares. */
const splitUci = (uci: string): [SquareName, SquareName] => {
  return [uci.slice(0, 2) as SquareName, uci.slice(2, 4) as SquareName];
};

/**
 * Numbers a ply as the move list does, counting on from the start position's move number. A
 * line that starts with Black's move counts as if White's move came before it.
 */
const getMoveNumber = (startFen: string, plyIndex: number) => {
  const { turn, fullmoves } = createPosition(startFen);
  const offset = turn === 'black' ? 1 : 0;
  return fullmoves + Math.floor((plyIndex + offset) / 2);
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
  };
};

/**
 * Turns a move made on the board into the drill's UCI form: castling as the king's two-square
 * move, and a pawn reaching the last rank promoted to a queen. Null when the move is not legal.
 */
export const parseBoardMove = (attempt: IAttempt, from: string, to: string): string | null => {
  const move = parseUci(from + to);
  if (!move || !('from' in move)) return null;

  const position = playUcis(createPosition(attempt.startFen), attempt.played);

  if (position.board.get(move.from)?.role === 'pawn') {
    const lastRank = squareRank(move.to) === 0 || squareRank(move.to) === 7;
    if (lastRank) move.promotion = 'queen';
  }

  const normalized = normalizeMove(position, move);
  return position.isLegal(normalized) ? formatUci(position, normalized) : null;
};

/**
 * Works out where the session stands, or null once it is over. A completed task already counts as
 * done, so it isn't counted twice.
 */
export const buildSessionProgress = (session: ISession): ISessionProgress | null => {
  const attempt = session.currentAttempt;
  if (!attempt) return null;

  const doneCount = session.tasks.filter((task) => task.done).length;
  const drills = attempt.candidateTasks.map((id) => session.tasks[id]!.drill);
  const chapterIds = new Set(drills.map((drill) => drill.chapterId));
  const startFen = attempt.startFen;
  const plyIndex =
    attempt.phase === EAttemptPhase.Complete ? attempt.played.length - 1 : attempt.played.length;
  const moveCounts = drills.map((drill) => getMoveNumber(startFen, drill.plies.length - 1));

  return {
    drillNumber: attempt.phase === EAttemptPhase.Complete ? doneCount : doneCount + 1,
    drillCount: session.tasks.length,
    lineCount: attempt.candidateTasks.length,
    chapterName: chapterIds.size === 1 ? drills[0]!.chapterName : null,
    side: attempt.side,
    moveNumber: getMoveNumber(startFen, plyIndex),
    minMoveCount: Math.min(...moveCounts),
    maxMoveCount: Math.max(...moveCounts),
  };
};

/**
 * Finds the author's comment on the app's move just played. A comment on the user's own move is
 * left out, because the app's reply replaces it at once. Candidates from different chapters may
 * comment on the same move differently; then it isn't known which one applies, and none shows.
 */
export const findMoveComment = (session: ISession): IMoveComment | null => {
  const attempt = session.currentAttempt;
  if (!attempt || attempt.played.length === 0) return null;

  const plyIndex = attempt.played.length - 1;
  const plies = attempt.candidateTasks.map((id) => session.tasks[id]!.drill.plies[plyIndex]!);
  const ply = plies[0]!;

  if (ply.color === attempt.side || ply.comment === null) return null;
  if (plies.some((other) => other.comment !== ply.comment)) return null;

  return {
    side: ply.color,
    moveNumber: getMoveNumber(attempt.startFen, plyIndex),
    san: ply.san,
    text: ply.comment,
  };
};
