import { describe, expect, it } from 'vitest';

import { summarizePgn } from './pgn-summary';
import { EPgnErrorCode } from './types';

describe('summarizePgn', () => {
  it('counts the drills and gives the line key of each', async () => {
    const result = await summarizePgn('1. e4 e5 (1... c5 2. Nf3 (2. c3) d6) 2. Nf3 *');

    expect(result).toEqual({
      ok: true,
      summary: {
        drillCount: 3,
        lineKeys: [expect.any(String), expect.any(String), expect.any(String)],
        preview: expect.any(Object),
      },
    });
    expect(result.ok && new Set(result.summary.lineKeys).size).toBe(3);
  });

  it('shows where the main line ends, not a variation', async () => {
    const result = await summarizePgn('1. e4 (1. d4 d5) e5 2. Nf3 (2. Bc4) Nc6 *');

    expect(result.ok && result.summary.preview).toEqual({
      fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R',
      lastMove: ['b8', 'c6'],
    });
  });

  it('gives the error of a PGN that cannot be read', async () => {
    const result = await summarizePgn('1. e4 e5 2. Ke3 *');

    expect(result).toMatchObject({ ok: false, error: { code: EPgnErrorCode.IllegalMove } });
  });
});
