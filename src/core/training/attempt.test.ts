import { describe, expect, it } from 'vitest';

import { ESide } from '@/core/chess/types';
import { parsePgn } from '@/core/pgn/pgn';
import type { IPly } from '@/core/pgn/types';

import { reduceAttempt, startAttempt } from './attempt';
import {
  EAttemptPhase,
  EHintLevel,
  type IAttempt,
  type TAttemptEvent,
  type TCandidateLines,
} from './types';

/** Parses a PGN and gives each of its lines to a task, numbered from 0. */
const buildLines = (pgn: string): TCandidateLines => {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return new Map(result.drills.map((drill, id): [number, readonly IPly[]] => [id, drill.plies]));
};

// Task 0: 1.e4 e5 2.Nf3 Nc6 ends on Black's move. Task 1: 1.e4 c5 2.Nf3 ends on White's.
const TREE = buildLines('1. e4 e5 (1... c5 2. Nf3) 2. Nf3 Nc6 *');
// Task 0 is the start of task 1, as when two chapters share a line.
const PREFIX: TCandidateLines = new Map([
  [0, buildLines('1. e4 e5 *').get(0)!],
  [1, buildLines('1. e4 e5 2. Nf3 *').get(0)!],
]);

const play = (attempt: IAttempt, lines: TCandidateLines, ...events: TAttemptEvent[]) => {
  return events.reduce((current, event) => reduceAttempt(current, event, lines), attempt);
};

const move = (uci: string): TAttemptEvent => ({ type: 'userMove', uci });
const reply = (random = 0): TAttemptEvent => ({ type: 'reply', random });
const retry = (): TAttemptEvent => ({ type: 'retry' });
const hint = (): TAttemptEvent => ({ type: 'hint' });

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('attempt', () => {
  describe('startAttempt', () => {
    it('waits for the user when the line starts with their side', () => {
      expect(startAttempt([0, 1], ESide.White, START_FEN, TREE)).toEqual({
        side: ESide.White,
        startFen: START_FEN,
        candidateTasks: [0, 1],
        completedTask: null,
        played: [],
        phase: EAttemptPhase.UserToMove,
        wrongMove: null,
        hint: null,
        learn: null,
      });
    });

    it('lets the app move first when the line starts with its side', () => {
      expect(startAttempt([0], ESide.Black, START_FEN, TREE).phase).toBe(EAttemptPhase.AppToMove);
    });
  });

  describe('reduceAttempt', () => {
    it('takes a move every candidate plays and hands the turn to the app', () => {
      const attempt = play(startAttempt([0, 1], ESide.White, START_FEN, TREE), TREE, move('e2e4'));

      expect(attempt).toMatchObject({
        candidateTasks: [0, 1],
        played: ['e2e4'],
        phase: EAttemptPhase.AppToMove,
      });
    });

    it('plays the reply of the candidate the number picks, dropping those that disagree', () => {
      const afterE4 = play(startAttempt([0, 1], ESide.White, START_FEN, TREE), TREE, move('e2e4'));

      expect(play(afterE4, TREE, reply(0))).toMatchObject({
        candidateTasks: [0],
        played: ['e2e4', 'e7e5'],
        phase: EAttemptPhase.UserToMove,
      });
      expect(play(afterE4, TREE, reply(0.999))).toMatchObject({
        candidateTasks: [1],
        played: ['e2e4', 'c7c5'],
      });
    });

    it('drops the candidates that disagree with a user move', () => {
      const black = startAttempt([0, 1], ESide.Black, START_FEN, TREE);

      expect(play(black, TREE, reply(), move('c7c5')).candidateTasks).toEqual([1]);
    });

    it('marks a move no candidate plays as wrong, and undoes it on retry', () => {
      const wrong = play(startAttempt([0, 1], ESide.White, START_FEN, TREE), TREE, move('d2d4'));

      expect(wrong).toMatchObject({
        phase: EAttemptPhase.Wrong,
        wrongMove: 'd2d4',
        played: [],
        candidateTasks: [0, 1],
      });
      expect(play(wrong, TREE, retry())).toMatchObject({
        phase: EAttemptPhase.UserToMove,
        wrongMove: null,
      });
    });

    it('completes on the app move when a line ends with it', () => {
      const attempt = play(
        startAttempt([0], ESide.White, START_FEN, TREE),
        TREE,
        move('e2e4'),
        reply(),
        move('g1f3'),
        reply(),
      );

      expect(attempt).toMatchObject({ phase: EAttemptPhase.Complete, completedTask: 0 });
    });

    it('completes on the user move when a line ends with it', () => {
      const attempt = play(
        startAttempt([1], ESide.White, START_FEN, TREE),
        TREE,
        move('e2e4'),
        reply(),
        move('g1f3'),
      );

      expect(attempt).toMatchObject({ phase: EAttemptPhase.Complete, completedTask: 1 });
    });

    it('completes a line that is the start of a longer one', () => {
      const attempt = play(
        startAttempt([0, 1], ESide.White, START_FEN, PREFIX),
        PREFIX,
        move('e2e4'),
        reply(),
      );

      expect(attempt).toMatchObject({
        phase: EAttemptPhase.Complete,
        completedTask: 0,
        candidateTasks: [0, 1],
      });
    });

    it('takes castling in the two-square form', () => {
      const lines = buildLines('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O *');
      const attempt = play(
        startAttempt([0], ESide.White, START_FEN, lines),
        lines,
        ...['e2e4', 'g1f3', 'f1c4'].flatMap((uci) => [move(uci), reply()]),
        move('e1g1'),
      );

      expect(attempt.phase).toBe(EAttemptPhase.Complete);
    });

    describe('hint', () => {
      const userToMove = startAttempt([0, 1], ESide.White, START_FEN, TREE);

      it('shows the piece, then the whole move, and no more', () => {
        const piece = play(userToMove, TREE, hint());
        expect(piece.hint).toEqual({ level: EHintLevel.Piece, uci: 'e2e4' });

        const arrow = play(piece, TREE, hint());
        expect(arrow.hint).toEqual({ level: EHintLevel.Arrow, uci: 'e2e4' });
        expect(reduceAttempt(arrow, hint(), TREE)).toBe(arrow);
      });

      it('clears after a correct move', () => {
        expect(play(userToMove, TREE, hint(), hint(), move('e2e4')).hint).toBeNull();
      });

      it('keeps the hint through a wrong move and Retry', () => {
        const arrow = { level: EHintLevel.Arrow, uci: 'e2e4' };
        expect(play(userToMove, TREE, hint(), hint(), move('d2d4')).hint).toEqual(arrow);
        expect(play(userToMove, TREE, hint(), hint(), move('d2d4'), retry()).hint).toEqual(arrow);
      });

      it('gives the first candidate’s move when the candidates differ', () => {
        const lines = buildLines('1. e4 (1. d4) *');
        expect(
          play(startAttempt([0, 1], ESide.White, START_FEN, lines), lines, hint()).hint?.uci,
        ).toBe('e2e4');
        expect(
          play(startAttempt([1], ESide.White, START_FEN, lines), lines, hint()).hint?.uci,
        ).toBe('d2d4');
      });

      it('gives castling as the king’s two-square move', () => {
        const lines = buildLines('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O *');
        const beforeCastling = play(
          startAttempt([0], ESide.White, START_FEN, lines),
          lines,
          ...['e2e4', 'g1f3', 'f1c4'].flatMap((uci) => [move(uci), reply()]),
        );

        expect(play(beforeCastling, lines, hint()).hint?.uci).toBe('e1g1');
      });
    });

    describe('events out of phase', () => {
      const userToMove = startAttempt([0], ESide.White, START_FEN, TREE);
      const appToMove = play(userToMove, TREE, move('e2e4'));
      const wrong = play(userToMove, TREE, move('d2d4'));
      const complete = play(appToMove, TREE, reply(), move('g1f3'), reply());

      const cases: [string, IAttempt, TAttemptEvent][] = [
        ['a user move while the app moves', appToMove, move('e7e5')],
        ['a reply while the user moves', userToMove, reply()],
        ['a retry with no wrong move', userToMove, retry()],
        ['a user move after a wrong one', wrong, move('e2e4')],
        ['a user move after the end', complete, move('a2a3')],
        ['a hint while the app moves', appToMove, hint()],
        ['a hint after a wrong move', wrong, hint()],
        ['a hint after the end', complete, hint()],
      ];

      it.each(cases)('ignores %s', (_, attempt, event) => {
        expect(reduceAttempt(attempt, event, TREE)).toBe(attempt);
      });
    });
  });
});
