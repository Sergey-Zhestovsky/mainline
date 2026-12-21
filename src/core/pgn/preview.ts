import { makeBoardFen } from 'chessops/fen';

import { createPosition, playUcis } from '@/core/chess/chess';

import type { IBoardPreview, IDrill } from './types';

/** Finds where a drill ends: the pieces after its last move, and that move's squares. */
export const buildBoardPreview = (drill: Pick<IDrill, 'startFen' | 'plies'>): IBoardPreview => {
  const position = playUcis(
    createPosition(drill.startFen),
    drill.plies.map((ply) => ply.uci),
  );
  const lastUci = drill.plies.at(-1)?.uci;

  return {
    fen: makeBoardFen(position.board),
    lastMove: lastUci ? [lastUci.slice(0, 2), lastUci.slice(2, 4)] : null,
  };
};
