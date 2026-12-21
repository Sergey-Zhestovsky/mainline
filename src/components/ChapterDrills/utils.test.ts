import { describe, expect, it } from 'vitest';

import { parsePgn } from '@/core/pgn/pgn';
import { ETargetSide } from '@/core/training/types';

import { readBoardOrientation, toDrillFileName } from './utils';

/** Parses a one-line PGN into its drill. */
const readDrill = (pgn: string) => {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return result.drills[0]!;
};

const NAJDORF = readDrill('1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 *');

describe('utils', () => {
  describe('toDrillFileName', () => {
    it('names the chapter and the last two moves', () => {
      expect(toDrillFileName('Sicilian Najdorf', NAJDORF)).toBe(
        'Sicilian Najdorf - 4.Nxd4 Nf6 5.Nc3 a6.pgn',
      );
    });

    it('writes every move of a shorter drill', () => {
      expect(toDrillFileName('Open', readDrill('1. e4 e5 *'))).toBe('Open - 1.e4 e5.pgn');
    });

    it('drops the characters file names cannot hold', () => {
      expect(toDrillFileName('Sicilian: 6.Be3 / 6.Bg5?', NAJDORF)).toBe(
        'Sicilian 6.Be3 6.Bg5 - 4.Nxd4 Nf6 5.Nc3 a6.pgn',
      );
    });

    it('calls the chapter "chapter" when nothing of its name is left', () => {
      expect(toDrillFileName('???', NAJDORF)).toBe('chapter - 4.Nxd4 Nf6 5.Nc3 a6.pgn');
    });
  });

  describe('readBoardOrientation', () => {
    it('puts Black at the bottom only for a Black chapter', () => {
      expect(readBoardOrientation({ side: ETargetSide.Black })).toBe('black');
      expect(readBoardOrientation({ side: ETargetSide.White })).toBe('white');
      expect(readBoardOrientation({ side: ETargetSide.Both })).toBe('white');
    });
  });
});
