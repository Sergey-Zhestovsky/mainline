import { describe, expect, it } from 'vitest';

import { parsePgn } from './pgn';
import { buildBoardPreview } from './preview';

/** Finds where the first drill of a PGN ends. */
const findFirstEnd = (pgn: string) => {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return buildBoardPreview(result.drills[0]!);
};

describe('buildBoardPreview', () => {
  it('gives the pieces after the last move, and its squares', () => {
    expect(findFirstEnd('1. e4 e5 2. Nf3 *')).toEqual({
      fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R',
      lastMove: ['g1', 'f3'],
    });
  });

  it('starts from the [FEN] header', () => {
    const pgn = '[FEN "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1"]\n[SetUp "1"]\n\n1. e4 *';

    expect(findFirstEnd(pgn)).toEqual({ fen: '4k3/8/8/8/4P3/8/8/4K3', lastMove: ['e2', 'e4'] });
  });

  it("gives a castle as the king's move", () => {
    const pgn = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O *';

    expect(findFirstEnd(pgn)).toEqual({
      fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1',
      lastMove: ['e1', 'g1'],
    });
  });

  it('shows the piece a pawn became', () => {
    const pgn = '[FEN "8/4P1k1/8/8/8/8/8/4K3 w - - 0 1"]\n[SetUp "1"]\n\n1. e8=N *';

    expect(findFirstEnd(pgn)).toEqual({ fen: '4N3/6k1/8/8/8/8/8/4K3', lastMove: ['e7', 'e8'] });
  });

  it('removes the pawn taken en passant', () => {
    const pgn = '1. e4 a6 2. e5 d5 3. exd6 *';

    expect(findFirstEnd(pgn)).toEqual({
      fen: 'rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR',
      lastMove: ['e5', 'd6'],
    });
  });

  it('has no last move for a line without moves', () => {
    expect(
      buildBoardPreview({
        startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        plies: [],
      }),
    ).toEqual({
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR',
      lastMove: null,
    });
  });
});
