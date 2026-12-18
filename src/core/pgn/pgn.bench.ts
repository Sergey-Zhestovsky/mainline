import fs from 'node:fs';
import path from 'node:path';

import { Chess, type Position } from 'chessops/chess';
import {
  ChildNode,
  makePgn,
  parsePgn as buildGames,
  type Node,
  type PgnNodeData,
} from 'chessops/pgn';
import { makeSanAndPlay, parseSan } from 'chessops/san';
import type { NormalMove } from 'chessops/types';
import { makeUci } from 'chessops/util';
import { expect, test } from 'vitest';

import { parsePgn } from './pgn';

const BUDGET_MS = 200;
const VARIATION_PLIES = 10;
const LONG_GAME = fs.readFileSync(path.resolve('fixtures/pgn/269-moves.pgn'), 'utf8');

/**
 * Builds a large PGN, starting from the 538-ply game in 269-moves.pgn. The function turns it into
 * a branching repertoire of about 530 lines and 5,800 plies, by adding a ten-ply variation at
 * every move of the main line.
 */
const buildLargePgn = (): { pgn: string; plyCount: number; lineCount: number } => {
  const isPromotion = (position: Position, move: NormalMove) => {
    const rank = move.to >> 3;
    return position.board.pawn.has(move.from) && (rank === 0 || rank === 7);
  };

  /** The first legal move found, other than `skipUci`. Promotions are skipped to keep SAN simple. */
  const pickMove = (position: Position, skipUci?: string): NormalMove | undefined => {
    for (const [from, dests] of position.allDests()) {
      for (const to of dests) {
        const move = { from, to };
        if (makeUci(move) !== skipUci && !isPromotion(position, move)) return move;
      }
    }

    return undefined;
  };

  const game = buildGames(LONG_GAME)[0]!;
  const position = Chess.default();
  let parent: Node<PgnNodeData> = game.moves;
  let plyCount = 0;
  let lineCount = 1;

  for (const node of game.moves.mainlineNodes()) {
    const mainMove = parseSan(position, node.data.san)!;
    const branch = position.clone();
    let branchParent = parent;
    let move = pickMove(branch, makeUci(mainMove));

    if (move) lineCount++;

    for (let ply = 0; ply < VARIATION_PLIES && move; ply++) {
      // Pushed after the main-line child, so it is written as a variation.
      const child = new ChildNode<PgnNodeData>({ san: makeSanAndPlay(branch, move) });
      branchParent.children.push(child);
      branchParent = child;
      plyCount++;
      move = pickMove(branch);
    }

    position.play(mainMove);
    parent = node;
    plyCount++;
  }

  return { pgn: makePgn(game), plyCount, lineCount };
};

test(`parsing a large PGN stays under ${BUDGET_MS} ms`, async ({ bench }) => {
  const { pgn, plyCount, lineCount } = buildLargePgn();
  const parsed = parsePgn(pgn);

  expect(parsed.ok && parsed.drills.length).toBe(lineCount);
  expect(plyCount).toBeGreaterThan(5000);

  const result = await bench(`parsePgn: ${lineCount} lines, ${plyCount} plies`, () => {
    parsePgn(pgn);
  }).run({ iterations: 10, time: 0, warmupIterations: 2 });

  expect(result.latency.mean).toBeLessThan(BUDGET_MS);
});

/**
 * A single long line, a tenth of the budget: the cost of replaying and keying one line, without
 * the branching.
 */
test(`parsing 269-moves.pgn stays under ${BUDGET_MS / 10} ms`, async ({ bench }) => {
  const parsed = parsePgn(LONG_GAME);

  expect(parsed.ok && parsed.drills.map((drill) => drill.plies.length)).toEqual([538]);

  const result = await bench('parsePgn: 269-moves.pgn, 1 line, 538 plies', () => {
    parsePgn(LONG_GAME);
  }).run({ iterations: 10, time: 0, warmupIterations: 2 });

  expect(result.latency.mean).toBeLessThan(BUDGET_MS / 10);
});
