import { describe, expect, it } from 'vitest';

import { exportDrill, removeDrill } from './edit';
import { parsePgn } from './pgn';
import type { IDrill } from './types';

/** Parses a PGN into its drills. */
const readDrills = (pgn: string): IDrill[] => {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return result.drills;
};

/** Writes each drill's moves as SAN, one string per drill. */
const listLines = (pgn: string) => {
  return readDrills(pgn).map((drill) => drill.plies.map((ply) => ply.san).join(' '));
};

/** Finds the key of the drill whose moves are these. */
const findKey = (pgn: string, moves: string) => {
  const drill = readDrills(pgn).find((item) => {
    return item.plies.map((ply) => ply.san).join(' ') === moves;
  });

  if (!drill) throw new Error(`No drill is ${moves}`);
  return drill.key;
};

const PRD_EXAMPLE = '[Event "PRD example"]\n\n1. e4 e5 (1... c5 2. Nf3 (2. c3) 2... d6) 2. Nf3 *';

const ANNOTATED = [
  '[Event "Annotated"]',
  '',
  '{Intro} 1. e4 $1 {Best by test [%cal Ge2e4]} 1... e5 (1... c5 {Sicilian}) 2. Nf3 $5 *',
].join('\n');

describe('edit', () => {
  describe('removeDrill', () => {
    it('removes a variation and keeps the moves other lines share', () => {
      const pgn = removeDrill(PRD_EXAMPLE, findKey(PRD_EXAMPLE, 'e4 c5 c3'));

      expect(listLines(pgn)).toEqual(['e4 e5 Nf3', 'e4 c5 Nf3 d6']);
    });

    it('removes a whole variation once nothing else goes through it', () => {
      const once = removeDrill(PRD_EXAMPLE, findKey(PRD_EXAMPLE, 'e4 c5 c3'));
      const pgn = removeDrill(once, findKey(once, 'e4 c5 Nf3 d6'));

      expect(listLines(pgn)).toEqual(['e4 e5 Nf3']);
    });

    it('puts the first variation in place of a removed main line', () => {
      const pgn = removeDrill(PRD_EXAMPLE, findKey(PRD_EXAMPLE, 'e4 e5 Nf3'));

      expect(listLines(pgn)).toEqual(['e4 c5 Nf3 d6', 'e4 c5 c3']);
      expect(pgn).toContain('1. e4 c5 2. Nf3 ( 2. c3 ) 2... d6');
    });

    it('keeps headers, comments, NAGs and shapes', () => {
      const pgn = removeDrill(ANNOTATED, findKey(ANNOTATED, 'e4 c5'));

      expect(pgn).toContain('[Event "Annotated"]');
      expect(pgn).toContain('{ Intro }');
      expect(pgn).toContain('1. e4 $1 { Best by test [%cal Ge2e4] }');
      expect(pgn).toContain('2. Nf3 $5');
      expect(pgn).not.toContain('Sicilian');
    });

    it('removes every copy of a line written twice', () => {
      const pgn = '1. e4 e5 (1... d5) (1... e5) 2. Nf3 *';
      const result = removeDrill(pgn, findKey(pgn, 'e4 d5'));

      expect(listLines(result)).toEqual(['e4 e5 Nf3']);
    });

    it('removes a shorter copy of the line that the cut would turn into a drill', () => {
      const pgn = '1. e4 (1. e4) (1. d4 d5) e5 *';
      const result = removeDrill(pgn, findKey(pgn, 'e4 e5'));

      expect(listLines(result)).toEqual(['d4 d5']);
      expect(result).not.toContain('e4');
    });

    it('keeps a shorter copy that another drill still extends', () => {
      const pgn = '1. e4 (1. e4) e5 (1... c5) *';
      const result = removeDrill(pgn, findKey(pgn, 'e4 c5'));

      expect(listLines(result)).toEqual(['e4 e5']);
    });

    it('refuses to remove the last line', () => {
      const pgn = '1. e4 e5 *';

      expect(() => removeDrill(pgn, findKey(pgn, 'e4 e5'))).toThrow(/last line/);
    });

    it('refuses to remove the last drill when only a shorter copy of it would be left', () => {
      const pgn = '1. e4 (1. e4) e5 *';

      expect(() => removeDrill(pgn, findKey(pgn, 'e4 e5'))).toThrow(/last line/);
    });

    it('refuses a key no line has', () => {
      expect(() => removeDrill(PRD_EXAMPLE, '0000000000000000')).toThrow(/No line/);
    });

    it('finds lines that start from a [FEN] position', () => {
      const pgn = [
        '[SetUp "1"]',
        '[FEN "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"]',
        '',
        '1... c5 (1... e5 2. Nf3) 2. Nf3 *',
      ].join('\n');

      const result = removeDrill(pgn, findKey(pgn, 'e5 Nf3'));

      expect(listLines(result)).toEqual(['c5 Nf3']);
    });
  });

  describe('exportDrill', () => {
    it("writes the chapter's headers and the one line", () => {
      const pgn = exportDrill(PRD_EXAMPLE, findKey(PRD_EXAMPLE, 'e4 c5 c3'));

      expect(pgn).toContain('[Event "PRD example"]');
      expect(listLines(pgn)).toEqual(['e4 c5 c3']);
    });

    it("keeps the line's comments, NAGs and shapes, and leaves out other lines", () => {
      const pgn = exportDrill(ANNOTATED, findKey(ANNOTATED, 'e4 c5'));

      expect(pgn).toContain('1. e4 $1 { Best by test [%cal Ge2e4] } 1... c5 { Sicilian }');
      expect(pgn).not.toContain('Nf3');
    });

    it('refuses a key no line has', () => {
      expect(() => exportDrill(PRD_EXAMPLE, '0000000000000000')).toThrow(/No line/);
    });
  });
});
