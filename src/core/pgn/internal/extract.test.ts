import { parsePgn as buildGames, emptyHeaders } from 'chessops/pgn';
import { describe, expect, it } from 'vitest';

import { ESide } from '@/core/chess/types';

import { EPgnErrorCode } from '../types';
import { extractDrills } from './extract';

const extract = (text: string) => extractDrills(buildGames(text, emptyHeaders)[0]!);

const extractSanLines = (text: string) => {
  const result = extract(text);
  if (!result.ok) throw new Error(result.error.message);
  return result.drills.map((drill) => drill.plies.map((ply) => ply.san).join(' '));
};

describe('extractDrills', () => {
  it('walks the main continuation first, then variations in the order written', () => {
    expect(extractSanLines('1. e4 e5 (1... c5 2. Nf3 (2. c3) 2... d6) 2. Nf3 *')).toEqual([
      'e4 e5 Nf3',
      'e4 c5 Nf3 d6',
      'e4 c5 c3',
    ]);
  });

  it('keeps opponent sidelines as separate lines even when the reply is the same', () => {
    expect(extractSanLines('1. e4 e5 (1... c5 2. Nf3) (1... e6 2. Nf3) 2. Nf3 *')).toEqual([
      'e4 e5 Nf3',
      'e4 c5 Nf3',
      'e4 e6 Nf3',
    ]);
  });

  it('drops a line repeated as its own variation', () => {
    expect(extractSanLines('1. e4 (1. e4) e5 *')).toEqual(['e4 e5']);
    expect(extractSanLines('1. e4 e5 (1... e5) *')).toEqual(['e4 e5']);
    expect(extractSanLines('1. e4 e5 (1... e5 2. Nf3 ) 2. Nf3 Nc6')).toEqual(['e4 e5 Nf3 Nc6']);
  });

  it('records the side, UCI and SAN of each ply', () => {
    const result = extract('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O *');
    expect(result.ok).toBe(true);

    if (result.ok) {
      const plies = result.drills[0]!.plies;

      expect(plies.map((ply) => ply.color)).toEqual([
        ESide.White,
        ESide.Black,
        ESide.White,
        ESide.Black,
        ESide.White,
        ESide.Black,
        ESide.White,
      ]);
      expect(plies.at(-1)).toMatchObject({ san: 'O-O', uci: 'e1g1' });
    }
  });

  it('accepts loose SAN and writes it in standard form', () => {
    expect(extractSanLines('1. e4 e5 2. Ng1-f3 Nc6 3. Bb5 a6 4. Bxc6 dxc6 5. 0-0 *')).toEqual([
      'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O',
    ]);
  });

  it('starts from the [FEN] header, with or without [SetUp "1"]', () => {
    const fen = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1';

    for (const headers of [`[SetUp "1"]\n[FEN "${fen}"]`, `[FEN "${fen}"]`]) {
      const result = extract(`${headers}\n\n1. e4 Kd7 *`);
      expect(result.ok && result.drills[0]!.startFen).toBe(fen);
    }
  });

  it('ignores the [FEN] header when [SetUp "0"] turns it off', () => {
    const result = extract('[SetUp "0"]\n[FEN "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1"]\n\n1. d4 *');

    expect(result.ok && result.drills[0]!.startFen).toBe(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    );
  });

  it('rejects an invalid [FEN] header', () => {
    const result = extract('[FEN "8/8/8/8/8/8/8/8 w - - 0 1"]\n\n1. e4 *');

    expect(!result.ok && result.error.code).toBe(EPgnErrorCode.InvalidFen);
  });

  it('names the line and the move of an illegal move, with its move number', () => {
    expect(extract('1. e4 e5 2. Nf3 (2. Nf3 Nf6 3. Ke3) 2... Nc6 *')).toEqual({
      ok: false,
      error: {
        code: EPgnErrorCode.IllegalMove,
        message: 'Line 2: 3.Ke3 is not legal in this position.',
        lineNumber: 2,
        move: '3.Ke3',
      },
    });

    const black = extract('1. e4 e5 2. Nf3 Ke7 3. d4 Qa1 *');
    expect(!black.ok && black.error.message).toBe('Line 1: 3...Qa1 is not legal in this position.');
  });

  it('rejects null moves', () => {
    expect(extract('1. e4 -- 2. d4 *').ok).toBe(false);
  });
});
