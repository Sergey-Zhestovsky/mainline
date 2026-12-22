import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parseUci } from 'chessops/util';
import { describe, expect, it } from 'vitest';

import { createPosition, extractFen4, formatUci, getMoveNumber, playUcis, splitUci } from './chess';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const CASTLING = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';

const uciOf = (fen: string, uci: string) => formatUci(createPosition(fen), parseUci(uci)!);

describe('chess', () => {
  describe('createPosition', () => {
    it('sets up a position from a FEN', () => {
      expect(makeFen(createPosition(START).toSetup())).toBe(START);
    });

    it('throws on an invalid FEN', () => {
      expect(() => createPosition('not a fen')).toThrow();
    });
  });

  describe('extractFen4', () => {
    it('keeps pieces, side to move, castling and en passant, and drops the move counters', () => {
      const fen4 = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

      expect(extractFen4(START)).toBe(fen4);
      expect(extractFen4(START.replace('0 1', '12 40'))).toBe(fen4);
    });

    it('ignores extra whitespace', () => {
      expect(extractFen4(`  ${START.replaceAll(' ', '  ')}  `)).toBe(extractFen4(START));
    });
  });

  describe('getMoveNumber', () => {
    it('counts on from the start position, White first', () => {
      const start = createPosition(START);

      expect([0, 1, 2, 3].map((index) => getMoveNumber(start, index))).toEqual([1, 1, 2, 2]);
    });

    it('counts a line that starts with Black as if White moved first', () => {
      const start = createPosition(START.replace(' w ', ' b ').replace('0 1', '0 8'));

      expect([0, 1, 2].map((index) => getMoveNumber(start, index))).toEqual([8, 9, 9]);
    });
  });

  describe('splitUci', () => {
    it('splits a move into its squares, leaving out the promotion piece', () => {
      expect(splitUci('g1f3')).toEqual(['g1', 'f3']);
      expect(splitUci('a7a8q')).toEqual(['a7', 'a8']);
    });
  });

  describe('formatUci', () => {
    it('writes a plain move as UCI', () => {
      expect(formatUci(Chess.default(), parseUci('g1f3')!)).toBe('g1f3');
    });

    it('writes castling as the king moving two squares, given either form', () => {
      expect(uciOf(CASTLING, 'e1h1')).toBe('e1g1');
      expect(uciOf(CASTLING, 'e1g1')).toBe('e1g1');
      expect(uciOf(CASTLING, 'e1a1')).toBe('e1c1');
      expect(uciOf(CASTLING.replace(' w ', ' b '), 'e8h8')).toBe('e8g8');
      expect(uciOf(CASTLING.replace(' w ', ' b '), 'e8a8')).toBe('e8c8');
    });

    it('keeps the promotion piece', () => {
      expect(uciOf('4k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'a7a8n')).toBe('a7a8n');
    });
  });

  describe('playUcis', () => {
    it('plays moves on a copy, leaving the given position alone', () => {
      const start = createPosition(START);
      const after = playUcis(start, ['e2e4', 'e7e5']);

      expect(makeFen(after.toSetup())).toBe(
        'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
      );
      expect(makeFen(start.toSetup())).toBe(START);
    });

    it('plays castling written either way', () => {
      const castled = '2kr3r/8/8/8/8/8/8/R4RK1 w - - 2 2';

      expect(makeFen(playUcis(createPosition(CASTLING), ['e1g1', 'e8c8']).toSetup())).toBe(castled);
      expect(makeFen(playUcis(createPosition(CASTLING), ['e1h1', 'e8a8']).toSetup())).toBe(castled);
    });

    it('throws on an illegal move', () => {
      expect(() => playUcis(createPosition(START), ['e2e5'])).toThrow('Illegal move: e2e5.');
    });
  });
});
