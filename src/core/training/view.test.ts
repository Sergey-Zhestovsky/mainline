import { describe, expect, it } from 'vitest';

import { parsePgn } from '@/core/pgn/pgn';
import { ESide, type IDrill } from '@/core/pgn/types';

import { reduceAttempt, startAttempt } from './attempt';
import type { IAttempt, TAttemptEvent } from './types';
import { buildBoardView, EMoveResult, parseBoardMove } from './view';

const drillOf = (pgn: string): IDrill => {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return result.drills[0]!;
};

const ITALIAN = drillOf('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O Nf6 5. d3 d6 *');
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const AFTER_D4 = 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1';

const play = (attempt: IAttempt, ...events: TAttemptEvent[]) => {
  return events.reduce(reduceAttempt, attempt);
};

const move = (uci: string): TAttemptEvent => ({ type: 'userMove', uci });
const reply = (): TAttemptEvent => ({ type: 'reply' });

/** The Italian as White, up to White's 4th move. */
const beforeCastling = () => {
  return play(
    startAttempt(ITALIAN, ESide.White),
    ...['e2e4', 'g1f3', 'f1c4'].flatMap((uci) => [move(uci), reply()]),
  );
};

describe('board view', () => {
  describe('buildBoardView', () => {
    it('shows the start, with the user side movable and its legal moves', () => {
      const view = buildBoardView(startAttempt(ITALIAN, ESide.White));

      expect(view.fen).toBe(START);
      expect(view.orientation).toBe(ESide.White);
      expect(view.movable).toBe(ESide.White);
      expect(view.destinations.get('e2')).toEqual(['e3', 'e4']);
      expect(view.destinations.get('e7')).toBeUndefined();
      expect(view.lastMove).toBeNull();
      expect(view.result).toBeNull();
    });

    it('turns the board for Black and locks it while the app moves', () => {
      const view = buildBoardView(startAttempt(ITALIAN, ESide.Black));

      expect(view.orientation).toBe(ESide.Black);
      expect(view.movable).toBeNull();
      expect(view.destinations.size).toBe(0);
    });

    it('marks a correct user move and locks the board until the reply', () => {
      const view = buildBoardView(play(startAttempt(ITALIAN, ESide.White), move('e2e4')));

      expect(view.fen).toBe(AFTER_E4);
      expect(view.lastMove).toEqual(['e2', 'e4']);
      expect(view.result).toBe(EMoveResult.Correct);
      expect(view.movable).toBeNull();
    });

    it('shows the app reply without a result', () => {
      const view = buildBoardView(play(startAttempt(ITALIAN, ESide.White), move('e2e4'), reply()));

      expect(view.lastMove).toEqual(['e7', 'e5']);
      expect(view.result).toBeNull();
      expect(view.movable).toBe(ESide.White);
    });

    it('keeps a wrong move on the board, marked, until it is undone', () => {
      const wrong = play(startAttempt(ITALIAN, ESide.White), move('d2d4'));
      const view = buildBoardView(wrong);

      expect(view.fen).toBe(AFTER_D4);
      expect(view.lastMove).toEqual(['d2', 'd4']);
      expect(view.result).toBe(EMoveResult.Wrong);
      expect(view.movable).toBeNull();

      const retried = buildBoardView(reduceAttempt(wrong, { type: 'retry' }));
      expect(retried.fen).toBe(START);
      expect(retried.result).toBeNull();
    });

    it('locks the board at the end, marking the last move only when the user played it', () => {
      const done = play(
        startAttempt(ITALIAN, ESide.Black),
        ...['e7e5', 'b8c6', 'f8c5', 'g8f6', 'd7d6'].flatMap((uci) => [reply(), move(uci)]),
      );
      const view = buildBoardView(done);

      expect(view.movable).toBeNull();
      expect(view.result).toBe(EMoveResult.Correct);
      expect(
        buildBoardView(play(beforeCastling(), move('e1g1'), reply(), move('d2d3'), reply())).result,
      ).toBeNull();
    });

    it('names the side in check', () => {
      const drill = drillOf('1. e4 f5 2. Qh5+ *');
      const view = buildBoardView(
        play(startAttempt(drill, ESide.White), move('e2e4'), reply(), move('d1h5')),
      );

      expect(view.check).toBe(ESide.Black);
    });
  });

  describe('parseBoardMove', () => {
    it('writes a legal board move as UCI', () => {
      expect(parseBoardMove(startAttempt(ITALIAN, ESide.White), 'e2', 'e4')).toBe('e2e4');
    });

    it('writes castling as the two-square king move, from either drop square', () => {
      expect(parseBoardMove(beforeCastling(), 'e1', 'g1')).toBe('e1g1');
      expect(parseBoardMove(beforeCastling(), 'e1', 'h1')).toBe('e1g1');
    });

    it('promotes a pawn reaching the last rank to a queen', () => {
      const drill = drillOf('[FEN "4k3/P7/8/8/8/8/8/4K3 w - - 0 1"]\n\n1. a8=Q+ *');

      expect(parseBoardMove(startAttempt(drill, ESide.White), 'a7', 'a8')).toBe('a7a8q');
    });

    it('gives null for an illegal move', () => {
      expect(parseBoardMove(startAttempt(ITALIAN, ESide.White), 'e2', 'e5')).toBeNull();
    });
  });
});
