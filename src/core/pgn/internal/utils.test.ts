import { makeFen } from 'chessops/fen';
import { describe, expect, it } from 'vitest';

import { createStartPosition, normalizePgn } from './utils';

const STANDARD_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const ENDGAME_FEN = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1';

/** Writes the start position these headers give as a FEN, or null when there is none. */
const readStartFen = (headers: Record<string, string>) => {
  const position = createStartPosition(new Map(Object.entries(headers)));
  return position ? makeFen(position.toSetup()) : null;
};

describe('utils', () => {
  describe('normalizePgn', () => {
    it('turns Windows and old Mac line endings into "\\n"', () => {
      expect(normalizePgn('[Event "x"]\r\n1. e4\re5 *')).toBe('[Event "x"]\n1. e4\ne5 *');
    });

    it('removes empty lines and lines of only spaces and tabs', () => {
      expect(normalizePgn('[Event "x"]\n\n \t\n1. e4 e5\n\n2. Nf3 *')).toBe(
        '[Event "x"]\n1. e4 e5\n2. Nf3 *',
      );
    });

    it('trims the text', () => {
      expect(normalizePgn('\n  1. e4 *  \n')).toBe('1. e4 *');
      expect(normalizePgn(' \r\n ')).toBe('');
    });
  });

  describe('createStartPosition', () => {
    it('uses the standard position when there is no [FEN] header', () => {
      expect(readStartFen({})).toBe(STANDARD_FEN);
      expect(readStartFen({ FEN: '  ' })).toBe(STANDARD_FEN);
    });

    it('sets up the [FEN] header, with or without [SetUp "1"]', () => {
      expect(readStartFen({ FEN: ENDGAME_FEN })).toBe(ENDGAME_FEN);
      expect(readStartFen({ SetUp: '1', FEN: ` ${ENDGAME_FEN} ` })).toBe(ENDGAME_FEN);
    });

    it('ignores the [FEN] header when [SetUp "0"] turns it off', () => {
      expect(readStartFen({ SetUp: '0', FEN: ENDGAME_FEN })).toBe(STANDARD_FEN);
    });

    it('returns null for a FEN that is not a valid position', () => {
      expect(readStartFen({ FEN: 'not a fen' })).toBeNull();
      expect(readStartFen({ FEN: '8/8/8/8/8/8/8/8 w - - 0 1' })).toBeNull();
    });
  });
});
