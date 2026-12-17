import { describe, expect, it } from 'vitest';

import { parsePgn } from '@/core/pgn/pgn';
import { ESide, type IDrill } from '@/core/pgn/types';

import { reduceAttempt, startAttempt } from './attempt';
import { EAttemptPhase, type IAttempt, type TAttemptEvent } from './types';

const getDrill = (pgn: string): IDrill => {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return result.drills[0]!;
};

// Ends on Black's move, and White castles on move 4.
const ITALIAN = getDrill('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O Nf6 5. d3 d6 *');
// Ends on White's move.
const SHORT = getDrill('1. e4 e5 2. Nf3 *');

const play = (attempt: IAttempt, ...events: TAttemptEvent[]) => {
  return events.reduce(reduceAttempt, attempt);
};

const move = (uci: string): TAttemptEvent => ({ type: 'userMove', uci });
const reply = (): TAttemptEvent => ({ type: 'reply' });

describe('attempt', () => {
  describe('start', () => {
    it('waits for the user when the drill starts with their side', () => {
      const attempt = startAttempt(ITALIAN, ESide.White);

      expect(attempt).toEqual({
        drill: ITALIAN,
        side: ESide.White,
        played: [],
        phase: EAttemptPhase.UserToMove,
        wrongMove: null,
      });
    });

    it('lets the app move first when the drill starts with its side', () => {
      expect(startAttempt(ITALIAN, ESide.Black).phase).toBe(EAttemptPhase.AppToMove);
    });

    it('starts from a FEN where Black moves first', () => {
      const drill = getDrill('[FEN "4k3/8/8/8/8/8/8/4K3 b - - 0 1"]\n\n1... Kd7 2. Kd2 *');

      expect(startAttempt(drill, ESide.Black).phase).toBe(EAttemptPhase.UserToMove);
      expect(startAttempt(drill, ESide.White).phase).toBe(EAttemptPhase.AppToMove);
    });
  });

  describe('moves', () => {
    it('takes a correct user move and hands the turn to the app', () => {
      const attempt = play(startAttempt(ITALIAN, ESide.White), move('e2e4'));

      expect(attempt.played).toEqual(['e2e4']);
      expect(attempt.phase).toBe(EAttemptPhase.AppToMove);
    });

    it('plays the app reply and hands the turn back', () => {
      const attempt = play(startAttempt(ITALIAN, ESide.White), move('e2e4'), reply());

      expect(attempt.played).toEqual(['e2e4', 'e7e5']);
      expect(attempt.phase).toBe(EAttemptPhase.UserToMove);
    });

    it('marks a move that is not in the drill as wrong, without playing it', () => {
      const attempt = play(startAttempt(ITALIAN, ESide.White), move('d2d4'));

      expect(attempt.phase).toBe(EAttemptPhase.Wrong);
      expect(attempt.wrongMove).toBe('d2d4');
      expect(attempt.played).toEqual([]);
    });

    it('undoes a wrong move on retry, and the right move is taken after', () => {
      const retried = play(startAttempt(ITALIAN, ESide.White), move('d2d4'), { type: 'retry' });

      expect(retried.phase).toBe(EAttemptPhase.UserToMove);
      expect(retried.wrongMove).toBeNull();
      expect(play(retried, move('e2e4')).played).toEqual(['e2e4']);
    });

    it('takes castling in the two-square form', () => {
      const before = play(
        startAttempt(ITALIAN, ESide.White),
        ...['e2e4', 'g1f3', 'f1c4'].flatMap((uci) => [move(uci), reply()]),
      );

      expect(play(before, move('e1g1')).played.at(-1)).toBe('e1g1');
    });
  });

  describe('end of the drill', () => {
    it('completes on the app reply when the drill ends with the app move', () => {
      const white = ['e2e4', 'g1f3', 'f1c4', 'e1g1', 'd2d3'];
      const attempt = play(
        startAttempt(ITALIAN, ESide.White),
        ...white.flatMap((uci) => [move(uci), reply()]),
      );

      expect(attempt.phase).toBe(EAttemptPhase.Complete);
      expect(attempt.played).toHaveLength(10);
    });

    it('completes on the user move when the drill ends with it', () => {
      const attempt = play(startAttempt(SHORT, ESide.White), move('e2e4'), reply(), move('g1f3'));

      expect(attempt.phase).toBe(EAttemptPhase.Complete);
    });

    it('plays the whole drill as Black', () => {
      const black = ['e7e5', 'b8c6', 'f8c5', 'g8f6', 'd7d6'];
      const attempt = play(
        startAttempt(ITALIAN, ESide.Black),
        ...black.flatMap((uci) => [reply(), move(uci)]),
      );

      expect(attempt.phase).toBe(EAttemptPhase.Complete);
      expect(attempt.played).toEqual(ITALIAN.plies.map((ply) => ply.uci));
    });

    it('starts again from the beginning on restart', () => {
      const done = play(startAttempt(SHORT, ESide.White), move('e2e4'), reply(), move('g1f3'));

      expect(play(done, { type: 'restart' })).toEqual(startAttempt(SHORT, ESide.White));
    });
  });

  describe('events out of phase', () => {
    const cases: [string, IAttempt, TAttemptEvent][] = [
      ['a user move while the app moves', startAttempt(ITALIAN, ESide.Black), move('e2e4')],
      ['a reply while the user moves', startAttempt(ITALIAN, ESide.White), reply()],
      ['a retry with no wrong move', startAttempt(ITALIAN, ESide.White), { type: 'retry' }],
      [
        'a user move after a wrong one',
        play(startAttempt(ITALIAN, ESide.White), move('d2d4')),
        move('e2e4'),
      ],
      [
        'a user move after the end',
        play(startAttempt(SHORT, ESide.White), move('e2e4'), reply(), move('g1f3')),
        move('a2a3'),
      ],
    ];

    it.each(cases)('ignores %s', (_, attempt, event) => {
      expect(reduceAttempt(attempt, event)).toBe(attempt);
    });
  });
});
