import { createPosition } from '@/core/chess/chess';

import type { IDrill } from './types';

/** One ply of a drill with its number in the move list. */
interface INumberedPly {
  san: string;
  moveNumber: number;
  isWhite: boolean;
}

/** The end of a drill as a list row shows it. */
export interface IDrillEnd {
  /** The last numbered moves, such as "8.f3 Be7 9.Qd2". */
  text: string;
  /** True when earlier moves are left out of `text`. */
  isCut: boolean;
  /** How many numbered moves the whole drill has: "1.e4 e5 2.Nf3" is two. */
  moveCount: number;
}

/**
 * Numbers each ply of a drill as a move list does. A drill that starts with Black's move counts
 * as if White's move came before it.
 */
const numberPlies = (drill: IDrill): INumberedPly[] => {
  const { turn, fullmoves } = createPosition(drill.startFen);
  const offset = turn === 'black' ? 1 : 0;

  return drill.plies.map((ply, index) => {
    return {
      san: ply.san,
      moveNumber: fullmoves + Math.floor((index + offset) / 2),
      isWhite: (index + offset) % 2 === 0,
    };
  });
};

/**
 * Writes plies with their move numbers. When the text starts with Black's move, it gets its
 * number too: "8...Be7 9.Qd2".
 */
const formatPlies = (plies: readonly INumberedPly[]) => {
  return plies
    .map((ply, index) => {
      if (ply.isWhite) return `${ply.moveNumber}.${ply.san}`;
      return index === 0 ? `${ply.moveNumber}...${ply.san}` : ply.san;
    })
    .join(' ');
};

/** Writes all of a drill's moves with their numbers, such as "1.e4 c5 2.Nf3". */
export const formatDrillMoves = (drill: IDrill) => formatPlies(numberPlies(drill));

/**
 * Describes the end of a drill: its last numbered moves, both plies of each, and how many moves
 * it has. With 2 shown moves, a drill that ends "7.a3 a6 8.f3 Be7 9.Qd2" gives "8.f3 Be7 9.Qd2".
 */
export const describeDrillEnd = (drill: IDrill, shownMoveCount: number): IDrillEnd => {
  const plies = numberPlies(drill);
  const first = plies.at(0);
  const last = plies.at(-1);

  if (!first || !last) return { text: '', isCut: false, moveCount: 0 };

  const firstShown = last.moveNumber - shownMoveCount + 1;
  const moveCount = last.moveNumber - first.moveNumber + 1;

  return {
    text: formatPlies(plies.filter((ply) => ply.moveNumber >= firstShown)),
    isCut: moveCount > shownMoveCount,
    moveCount,
  };
};
