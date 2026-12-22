import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parseUci } from 'chessops/util';
import { describe, expect, it } from 'vitest';

import { formatUci, playUcis, createPosition } from './chess';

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
