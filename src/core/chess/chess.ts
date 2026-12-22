import { castlingSide, Chess, normalizeMove, type Position } from 'chessops/chess';
import { parseFen } from 'chessops/fen';
import { isNormal, type Color, type Move } from 'chessops/types';
import { kingCastlesTo, makeSquare, makeUci, parseUci } from 'chessops/util';

import { ESide } from '@/core/pgn/types';

/** Sets up a position from a FEN. Throws on an invalid FEN, so callers pass only checked ones. */
export const createPosition = (fen: string): Position => {
  return Chess.fromSetup(parseFen(fen).unwrap()).unwrap();
};

/** Converts a chessops color into the side it names. */
export const convertColorToSide = (color: Color) => (color === 'white' ? ESide.White : ESide.Black);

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
