import { castlingSide, Chess, normalizeMove, type Position } from 'chessops/chess';
import { parseFen } from 'chessops/fen';
import { isNormal, type Color, type Move, type SquareName } from 'chessops/types';
import { kingCastlesTo, makeSquare, makeUci, parseUci } from 'chessops/util';

import { ESide } from './types';

/** Sets up a position from a FEN. Throws on an invalid FEN, so callers pass only checked ones. */
export const createPosition = (fen: string): Position => {
  return Chess.fromSetup(parseFen(fen).unwrap()).unwrap();
};

/**
 * Keeps the first four FEN fields: pieces, side to move, castling and en passant. Move counters are
 * left out, so they never make two identical positions differ. Line keys hash its result, so what
 * it returns must never change.
 */
export const extractFen4 = (fen: string) => fen.trim().split(/\s+/).slice(0, 4).join(' ');

/** Converts a chessops color into the side it names. */
export const convertColorToSide = (color: Color) => (color === 'white' ? ESide.White : ESide.Black);

/**
 * Numbers a ply as the move list does, counting on from the start position's move number. A line
 * that starts with Black's move counts as if White's move came before it.
 */
export const getMoveNumber = (start: Position, plyIndex: number) => {
  const offset = start.turn === 'black' ? 1 : 0;
  return start.fullmoves + Math.floor((plyIndex + offset) / 2);
};

/** Splits a UCI move into its from and to squares. */
export const splitUci = (uci: string): [SquareName, SquareName] => {
  return [uci.slice(0, 2) as SquareName, uci.slice(2, 4) as SquareName];
};

/**
 * Writes a move as UCI, with castling as the king's two-square move ("e1g1"). Chessops writes
 * castling as the king taking its rook ("e1h1"), so both forms end up the same.
 */
export const formatUci = (position: Position, move: Move) => {
  const castling = castlingSide(position, move);
  if (!castling || !isNormal(move)) return makeUci(move);
  return makeSquare(move.from) + makeSquare(kingCastlesTo(position.turn, castling));
};

/**
 * Plays UCI moves on a copy of the position. Throws on a move that is not legal.
 */
export const playUcis = (position: Position, ucis: readonly string[]): Position => {
  const next = position.clone();

  for (const uci of ucis) {
    const move = parseUci(uci);
    const normalized = move && normalizeMove(next, move);

    if (!normalized || !next.isLegal(normalized)) {
      throw new Error(`Illegal move: ${uci}.`);
    }

    next.play(normalized);
  }

  return next;
};
