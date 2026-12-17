import { normalizeMove, type Position } from 'chessops/chess';
import { chessgroundDests } from 'chessops/compat';
import { makeFen } from 'chessops/fen';
import type { SquareName } from 'chessops/types';
import { parseUci, squareRank } from 'chessops/util';

import { formatUci, playUcis, createPosition } from '@/core/chess/chess';
import { ESide } from '@/core/pgn/types';

import { EAttemptPhase, type IAttempt } from './types';

export enum EMoveResult {
  Correct = 'correct',
  Wrong = 'wrong',
}

// What the board shows for an attempt.
export interface IBoardView {
  fen: string;
  orientation: ESide; // the user's side is at the bottom
  movable: ESide | null; // the side whose pieces may move; null locks the board
  destinations: Map<SquareName, SquareName[]>; // where each piece may go; empty when locked
  lastMove: [SquareName, SquareName] | null;
  result: EMoveResult | null; // how the last move went, when the user played it
  check: ESide | null; // the side in check
}

const convertColorToSide = (color: 'white' | 'black') => {
  return color === 'white' ? ESide.White : ESide.Black;
};

/** Splits a UCI move into its from and to squares. */
const splitUci = (uci: string): [SquareName, SquareName] => {
  return [uci.slice(0, 2) as SquareName, uci.slice(2, 4) as SquareName];
};

/** Sets up the position after the moves played so far. */
const buildCurrentPosition = (attempt: IAttempt): Position => {
  return playUcis(createPosition(attempt.drill.startFen), attempt.played);
};

/**
 * Works out what the board shows for an attempt. A wrong move stays on the board until it is
 * undone, so the board matches what the user just did.
 */
export const buildBoardView = (attempt: IAttempt): IBoardView => {
  const wrongMove = attempt.phase === EAttemptPhase.Wrong && attempt.wrongMove;
  const position = playUcis(
    createPosition(attempt.drill.startFen),
    wrongMove ? [...attempt.played, wrongMove] : attempt.played,
  );
  const lastUci = wrongMove || attempt.played.at(-1);
  const lastPly = attempt.drill.plies[attempt.played.length - 1];
  const isUserToMove = attempt.phase === EAttemptPhase.UserToMove;

  let result: EMoveResult | null = null;
  if (wrongMove) result = EMoveResult.Wrong;
  else if (lastPly?.color === attempt.side) result = EMoveResult.Correct;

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

  const position = buildCurrentPosition(attempt);

  if (position.board.get(move.from)?.role === 'pawn') {
    const lastRank = squareRank(move.to) === 0 || squareRank(move.to) === 7;
    if (lastRank) move.promotion = 'queen';
  }

  const normalized = normalizeMove(position, move);
  return position.isLegal(normalized) ? formatUci(position, normalized) : null;
};
