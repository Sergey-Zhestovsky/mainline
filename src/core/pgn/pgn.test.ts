import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { ESide } from '@/core/chess/types';

import { parsePgn } from './pgn';
import { EPgnErrorCode } from './types';

interface IExpectedLine {
  san: string;
  uci: string;
  key: string;
}

type TExpected = { lines: IExpectedLine[] } | { error: string };

const FIXTURES = path.resolve('fixtures/pgn');
const readFixture = (name: string) => fs.readFileSync(path.join(FIXTURES, name), 'utf8');

describe('parsePgn', () => {
  describe('fixtures', () => {
    const fixturesWithExpected = fs
      .readdirSync(FIXTURES)
      .filter((name) => name.endsWith('.expected.json'))
      .map((name) => name.replace(/\.expected\.json$/, ''));

    it.each(fixturesWithExpected)('%s', (name) => {
      const expected = JSON.parse(readFixture(`${name}.expected.json`)) as TExpected;
      const result = parsePgn(readFixture(`${name}.pgn`));

      if ('error' in expected) {
        expect(!result.ok && result.error.message).toBe(expected.error);
        return;
      }

      expect(result.ok).toBe(true);

      if (result.ok) {
        const lines = result.drills.map((drill) => {
          return {
            san: drill.plies.map((ply) => ply.san).join(' '),
            uci: drill.plies.map((ply) => ply.uci).join(' '),
            key: drill.key,
          };
        });

        expect(lines).toEqual(expected.lines);
      }
    });

    it.each([
      ['193-moves.pgn', 385],
      ['269-moves.pgn', 538],
    ])('%s is one line of %i plies', (name, plyCount) => {
      const result = parsePgn(readFixture(name));

      expect(result.ok && result.drills.map((drill) => drill.plies.length)).toEqual([plyCount]);
    });
  });

  describe('annotations', () => {
    it('reads comments, shapes and NAGs after each move', () => {
      const result = parsePgn(readFixture('annotations.pgn'));
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const [main, gambit] = result.drills;

      expect(main!.plies).toEqual([
        {
          san: 'e4',
          uci: 'e2e4',
          color: ESide.White,
          nags: [1],
          comment: 'Best by test',
          shapes: [
            { from: 'e2', to: 'e4', color: 'green' },
            { from: 'd2', to: 'd4', color: 'red' },
            { from: 'e4', to: null, color: 'yellow' },
          ],
        },
        {
          san: 'e5',
          uci: 'e7e5',
          color: ESide.Black,
          nags: [2, 14, 32],
          comment: 'Solid',
          shapes: [],
        },
        { san: 'Nf3', uci: 'g1f3', color: ESide.White, nags: [5], comment: null, shapes: [] },
      ]);
      expect(gambit!.plies.at(-1)).toMatchObject({ nags: [6], comment: "The King's Gambit" });
    });
  });

  describe('errors', () => {
    it.each(['', '   \n\t', '[Event "x"]\n\n*'])('rejects a PGN with no moves: %j', (text) => {
      expect(parsePgn(text)).toEqual({
        ok: false,
        error: { code: EPgnErrorCode.NoMoves, message: 'This PGN has no moves.' },
      });
    });

    it('stops at the first error: syntax comes before legality', () => {
      const result = parsePgn('1. e4 e5 2. Ke3 )');

      expect(!result.ok && result.error.code).toBe(EPgnErrorCode.Syntax);
    });
  });

  describe('blank lines', () => {
    it.each([
      ['between moves', '[Event "x"]\n\n1. e4 e5\n\n2. Nf3 Nc6 (2... d6) *'],
      ['before a variation', '[Event "x"]\n\n1. e4 e5\n\n(1... c5 2. Nf3) 2. Nf3 Nc6 *'],
      ['with spaces and CRLF', '[Event "x"]\r\n\r\n1. e4 e5\r\n  \r\n2. Nf3 Nc6 *'],
    ])('keeps every move after a blank line %s', (_, text) => {
      const result = parsePgn(text);

      expect(result.ok && result.drills.length).toBeGreaterThan(0);
      expect(result.ok && result.drills[0]!.plies.map((ply) => ply.san)).toEqual([
        'e4',
        'e5',
        'Nf3',
        'Nc6',
      ]);
    });

    it('gives the same drills as the same moves without blank lines', () => {
      const spread = '[Event "x"]\n\n1. e4 e5\n\n(1... c5\n\n2. Nf3)\n\n2. Nf3 Nc6 *';
      const oneBlock = '[Event "x"]\n\n1. e4 e5 (1... c5 2. Nf3) 2. Nf3 Nc6 *';

      expect(parsePgn(spread)).toEqual(parsePgn(oneBlock));
    });
  });

  describe('suggested name', () => {
    it.each([
      [
        'the [Opening] header first',
        '[Event "Club game"]\n[Opening "Sicilian Najdorf"]',
        'Sicilian Najdorf',
      ],
      [
        'the [Event] header without an opening',
        '[Event " Najdorf repertoire "]',
        'Najdorf repertoire',
      ],
      ['an [Event] after an unknown opening', '[Event "Najdorf"]\n[Opening "?"]', 'Najdorf'],
      ['null when both are unknown', '[Event "?"]\n[Opening ""]', null],
      ['null without headers', '', null],
    ])('reads %s', (_, headers, name) => {
      const result = parsePgn(`${headers}\n\n1. e4 c5 *`);

      expect(result.ok && result.name).toBe(name);
    });
  });
});
