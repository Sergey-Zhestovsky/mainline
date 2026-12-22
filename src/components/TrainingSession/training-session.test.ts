import { describe, expect, it } from 'vitest';

import { ESide } from '@/core/chess/types';
import { parsePgn } from '@/core/pgn/pgn';
import type { IDrill } from '@/core/pgn/types';
import { reduceSession, startSession } from '@/core/training/session';
import {
  ESessionOrder,
  ESessionType,
  ETargetSide,
  type ISession,
  type TSessionEvent,
} from '@/core/training/types';
import { buildSessionProgress } from '@/core/training/view';

import {
  buildMoveRows,
  describeLearnStep,
  describeMoveProgress,
  describeStatus,
  formatMove,
  nameDrill,
} from './training-session';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const LINE = '1. e4 e5 2. Nf3 Nc6 *';

const parseDrills = (pgn: string): IDrill[] => {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return result.drills;
};

/** Starts a session on the drills of each PGN, one chapter per PGN, played as White. */
const startChapters = (pgns: string[], type = ESessionType.Train) => {
  const chapters = pgns.map((pgn, index) => ({
    id: `chapter-${index}`,
    name: `Chapter ${index + 1}`,
    side: ETargetSide.White,
    drills: parseDrills(pgn),
  }));

  return startSession(
    { type: type, chapters: chapters, sidePick: ETargetSide.White, order: ESessionOrder.Shuffle },
    () => 0,
  );
};

const play = (session: ISession, ...events: TSessionEvent[]) =>
  events.reduce(reduceSession, session);
const move = (uci: string): TSessionEvent => ({ type: 'userMove', uci });
const reply: TSessionEvent = { type: 'reply', random: 0 };

/** Describes the status of a session's current attempt. */
const statusOf = (session: ISession) => describeStatus(session, session.currentAttempt!);

/** Plays the whole line of a one-drill session as White. */
const playLine = (session: ISession) => {
  return play(session, move('e2e4'), reply, move('g1f3'), reply);
};

describe('training-session', () => {
  describe('formatMove', () => {
    it('writes one dot after White’s move number and three after Black’s', () => {
      expect(formatMove({ side: ESide.White, moveNumber: 6, san: 'Be3' })).toBe('6.Be3');
      expect(formatMove({ side: ESide.Black, moveNumber: 6, san: 'e5' })).toBe('6...e5');
    });
  });

  describe('nameDrill and describeMoveProgress', () => {
    it('names the chapter and the line length when one line is left', () => {
      const progress = buildSessionProgress(startChapters([LINE]))!;

      expect(nameDrill(progress)).toBe('Chapter 1');
      expect(describeMoveProgress(progress)).toBe('Move 1 of 2');
    });

    it('counts the lines and gives the range of lengths across chapters', () => {
      const progress = buildSessionProgress(startChapters([LINE, '1. e4 c5 *']))!;

      expect(nameDrill(progress)).toBe('2 lines possible');
      expect(describeMoveProgress(progress)).toBe('Move 1 of 1–2');
    });
  });

  describe('describeStatus', () => {
    it('asks for the user’s move', () => {
      expect(statusOf(startChapters([LINE]))).toEqual({
        tone: 'info',
        title: 'Your move',
        text: 'White to play.',
      });
    });

    it('confirms a correct move until the reply', () => {
      expect(statusOf(play(startChapters([LINE]), move('e2e4')))).toEqual({
        tone: 'success',
        title: 'Correct',
        text: '1.e4.',
      });
    });

    it('names a wrong move', () => {
      expect(statusOf(play(startChapters([LINE]), move('d2d4')))).toEqual({
        tone: 'error',
        title: 'Wrong move',
        text: '1.d4 is not in this line.',
      });
    });

    it('names the piece first, then the whole move', () => {
      const piece = play(startChapters([LINE]), { type: 'hint' });
      expect(statusOf(piece).text).toBe(
        'Move the pawn on e2. Click Hint again to see the full move.',
      );

      expect(statusOf(play(piece, { type: 'hint' })).text).toBe('Play e4.');
    });

    it('counts the drills left after one ends, and says when the session is done', () => {
      const first = playLine(startChapters([LINE, '1. d4 d5 *']));
      expect(statusOf(first)).toEqual({
        tone: 'success',
        title: 'Drill complete',
        text: '1 drill left in this session.',
      });

      const last = playLine(startChapters([LINE]));
      expect(statusOf(last)).toEqual({
        tone: 'success',
        title: 'Session complete',
        text: 'All 1 drill done.',
      });
    });

    it('guides the learning step and each practice run', () => {
      const learning = startChapters([LINE], ESessionType.Learn);
      expect(statusOf(learning).title).toBe('Learning step');
      expect(describeLearnStep(learning.currentAttempt!)).toBe('Learning step');

      const learned = playLine(learning);
      expect(statusOf(learned).title).toBe('Learning step done');

      const practice = play(learned, { type: 'continueLearning' });
      expect(statusOf(practice).title).toBe('Practice 1 of 3');
      expect(describeLearnStep(practice.currentAttempt!)).toBe('Practice 1 of 3');

      const practiced = playLine(practice);
      expect(statusOf(practiced)).toEqual({
        tone: 'learn',
        title: 'Practice 1 of 3 done',
        text: '2 more runs to go.',
      });
      expect(describeLearnStep(practiced.currentAttempt!)).toBe('Practice 1 of 3');
    });
  });

  describe('buildMoveRows', () => {
    it('pairs the moves by number and marks the last one', () => {
      expect(buildMoveRows(START, ['e4', 'e5', 'Nf3'], false)).toEqual([
        {
          moveNumber: 1,
          white: { san: 'e4', isLast: false },
          black: { san: 'e5', isLast: false },
        },
        { moveNumber: 2, white: { san: 'Nf3', isLast: true }, black: null },
      ]);
    });

    it('adds a placeholder for the move to come', () => {
      expect(buildMoveRows(START, ['e4'], true)).toEqual([
        {
          moveNumber: 1,
          white: { san: 'e4', isLast: true },
          black: { san: null, isLast: false },
        },
      ]);
    });

    it('starts a line from a FEN with Black to move in Black’s column', () => {
      const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 7';

      expect(buildMoveRows(fen, ['e5', 'Nf3'], false)).toEqual([
        { moveNumber: 7, white: null, black: { san: 'e5', isLast: false } },
        { moveNumber: 8, white: { san: 'Nf3', isLast: true }, black: null },
      ]);
    });
  });
});
