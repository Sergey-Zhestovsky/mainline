import { describe, expect, it } from 'vitest';

import { describeDrillEnd, formatDrillMoves } from './notation';
import { parsePgn } from './pgn';
import type { IDrill } from './types';

/** Parses a one-line PGN into its drill. */
const readDrill = (pgn: string): IDrill => {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return result.drills[0]!;
};

const NAJDORF = readDrill('1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 *');
const ENDS_WITH_WHITE = readDrill(
  '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e5 7. Nb3 Be6 8. f3 Be7 9. Qd2 *',
);
const FROM_BLACK = readDrill(
  '[SetUp "1"]\n[FEN "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"]\n\n1... c5 2. Nf3 d6 *',
);

describe('notation', () => {
  describe('formatDrillMoves', () => {
    it('writes every move with its number', () => {
      expect(formatDrillMoves(NAJDORF)).toBe('1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6');
    });

    it("numbers a first ply that is Black's move", () => {
      expect(formatDrillMoves(FROM_BLACK)).toBe('1...c5 2.Nf3 d6');
    });
  });

  describe('describeDrillEnd', () => {
    it('writes the last numbered moves, both plies of each', () => {
      expect(describeDrillEnd(NAJDORF, 2)).toEqual({
        text: '4.Nxd4 Nf6 5.Nc3 a6',
        isCut: true,
        moveCount: 5,
      });
    });

    it("ends with White's move when the drill does", () => {
      expect(describeDrillEnd(ENDS_WITH_WHITE, 2).text).toBe('8.f3 Be7 9.Qd2');
    });

    it("numbers a first ply that is Black's move and counts moves from it", () => {
      expect(describeDrillEnd(FROM_BLACK, 2)).toEqual({
        text: '1...c5 2.Nf3 d6',
        isCut: false,
        moveCount: 2,
      });
    });

    it('writes the whole drill when it is shorter', () => {
      expect(describeDrillEnd(FROM_BLACK, 4)).toMatchObject({
        text: '1...c5 2.Nf3 d6',
        isCut: false,
      });
    });
  });
});
