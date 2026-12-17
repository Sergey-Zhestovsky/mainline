import { describe, expect, it } from 'vitest';

import { parsePgn } from '../pgn';
import { extendLineKey, extractFen4, finishLineKey, hashFnv1a64, startLineKey } from './line-key';

const START_FEN4 = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
const START_FEN = `${START_FEN4} 0 1`;

const buildPgnWithFen = (fen: string, moves: string) => `[SetUp "1"]\n[FEN "${fen}"]\n\n${moves}`;

const extractKeys = (pgn: string) => {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return result.drills.map((drill) => drill.key);
};

describe('line key', () => {
  describe('hashFnv1a64', () => {
    it('matches the published FNV-1a 64-bit test vectors', () => {
      expect(hashFnv1a64('')).toBe('cbf29ce484222325');
      expect(hashFnv1a64('a')).toBe('af63dc4c8601ec8c');
      expect(hashFnv1a64('foobar')).toBe('85944171f73967e8');
    });

    it('hashes the UTF-8 bytes, not UTF-16 code units', () => {
      expect(hashFnv1a64('\u00e9')).not.toBe(hashFnv1a64('e\u0301'));
      expect(hashFnv1a64('\u265e')).toMatch(/^[0-9a-f]{16}$/);
    });
  });

  describe('extractFen4', () => {
    it('keeps pieces, side to move, castling and en passant, and drops the move counters', () => {
      expect(extractFen4(START_FEN)).toBe(START_FEN4);
      expect(extractFen4(START_FEN.replace('0 1', '12 40'))).toBe(extractFen4(START_FEN));
    });
  });

  describe('startLineKey, extendLineKey, finishLineKey', () => {
    it('hash the first four FEN fields, then "|", then the moves joined by one space', () => {
      let state = startLineKey(START_FEN);
      state = extendLineKey(state, 'e2e4', true);
      state = extendLineKey(state, 'e7e5', false);
      state = extendLineKey(state, 'g1f3', false);

      expect(finishLineKey(state)).toBe(hashFnv1a64(`${START_FEN4}|e2e4 e7e5 g1f3`));
    });

    it('give a one-move line no separator after "|"', () => {
      const state = extendLineKey(startLineKey(START_FEN), 'e2e4', true);

      expect(finishLineKey(state)).toBe(hashFnv1a64(`${START_FEN4}|e2e4`));
    });

    it('leave the state passed in unchanged, so branches can share it', () => {
      const shared = extendLineKey(startLineKey(START_FEN), 'e2e4', true);
      const mainLine = finishLineKey(extendLineKey(shared, 'e7e5', false));
      const sideLine = finishLineKey(extendLineKey(shared, 'c7c5', false));

      expect(finishLineKey(shared)).toBe(hashFnv1a64(`${START_FEN4}|e2e4`));
      expect(mainLine).not.toBe(sideLine);
    });
  });

  // These keys are stored by later features. If one of these tests fails, the key definition has
  // changed: revert the change instead of updating the expected values.
  describe('line key golden values', () => {
    it.each([
      ['1. e4 e5 2. Nf3 *', 'f7ebc993001a9113'],
      ['1. e4 c5 2. Nf3 d6 *', 'aea2ad54ce0e5652'],
      ['1. e4 Nf6 2. e5 d5 3. exd6 *', '4e5dffc0290913ba'],
      [
        buildPgnWithFen('4k3/1P6/8/8/8/8/8/R3K2R w KQ - 0 1', '1. O-O Ke7 2. b8=Q *'),
        'ce0db1e1b2329ad2',
      ],
      [
        buildPgnWithFen('4k3/1P6/8/8/8/8/8/R3K2R w KQ - 0 1', '1. O-O-O Kf7 2. b8=N *'),
        'd3a15ec3d3e00a0c',
      ],
      [
        buildPgnWithFen(
          'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
          '3... a6 4. Ba4 Nf6 5. O-O *',
        ),
        '219cb3539273c793',
      ],
    ])('%s', (pgn, key) => {
      expect(extractKeys(pgn)).toEqual([key]);
    });

    it('ignores move counters in the start position', () => {
      const later = buildPgnWithFen(START_FEN.replace('0 1', '7 23'), '23. e4 *');

      expect(extractKeys(later)).toEqual(extractKeys('1. e4 *'));
    });

    it('ignores an en passant square when no en passant capture is possible', () => {
      const afterE4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq';
      const withSquare = parsePgn(buildPgnWithFen(`${afterE4} e3 0 1`, '1... e5 *'));

      expect(withSquare.ok && withSquare.drills[0]!.startFen).toBe(`${afterE4} - 0 1`);
      expect(extractKeys(buildPgnWithFen(`${afterE4} e3 0 1`, '1... e5 *'))).toEqual(
        extractKeys(buildPgnWithFen(`${afterE4} - 0 1`, '1... e5 *')),
      );
    });
  });
});
