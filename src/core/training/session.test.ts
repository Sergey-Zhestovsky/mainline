import { describe, expect, it } from 'vitest';

import { ESide } from '@/core/chess/types';
import { parsePgn } from '@/core/pgn/pgn';
import type { IDrill } from '@/core/pgn/types';

import { LEARN_PRACTICE_RUNS } from './constants';
import { canStartLearning, reduceSession, startSession } from './session';
import {
  EAttemptPhase,
  EHintLevel,
  ELearnStep,
  ESessionOrder,
  ESessionType,
  ETargetSide,
  type ISession,
  type ISessionChapter,
  type TSessionEvent,
} from './types';

const parseDrills = (pgn: string): IDrill[] => {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return result.drills;
};

const createChapter = (id: string, pgn: string, side = ETargetSide.Both): ISessionChapter => {
  return { id, name: `Chapter ${id}`, side, drills: parseDrills(pgn) };
};

// Two drills: 1.e4 e5 2.Nf3 Nc6 ends on Black's move, 1.e4 c5 2.Nf3 ends on White's.
const TREE = createChapter('tree', '1. e4 e5 (1... c5 2. Nf3) 2. Nf3 Nc6 *');

// Makes a random source that always returns the same number. 0.999 never swaps in the shuffle
// and picks the last item. 0 picks the first.
const fixedRandom = (value: number) => () => value;

const start = (
  chapters: ISessionChapter[],
  sidePick = ETargetSide.White,
  order = ESessionOrder.Sequence,
  random = fixedRandom(0.999),
  type = ESessionType.Train,
) => {
  return startSession({ type, chapters, sidePick, order }, random);
};

const play = (session: ISession, ...events: TSessionEvent[]) => {
  return events.reduce(reduceSession, session);
};

const move = (uci: string): TSessionEvent => ({ type: 'userMove', uci });
const reply = (random = 0): TSessionEvent => ({ type: 'reply', random });
const nextDrill = (random = 0): TSessionEvent => ({ type: 'nextDrill', random });
const retry = (): TSessionEvent => ({ type: 'retry' });
const retryDrill = (): TSessionEvent => ({ type: 'retryDrill' });
const learn = (): TSessionEvent => ({ type: 'learn' });
const continueLearning = (): TSessionEvent => ({ type: 'continueLearning' });
const showAgain = (): TSessionEvent => ({ type: 'showAgain' });
const skip = (random = 0): TSessionEvent => ({ type: 'skip', random });

/** Starts a learn session as White. */
const startLearning = (chapters: ISessionChapter[], order = ESessionOrder.Sequence) => {
  return start(chapters, ETargetSide.White, order, fixedRandom(0.999), ESessionType.Learn);
};

/** Plays the first TREE drill through its learning step and every practice run. */
const learnOpenGame = (session: ISession) => {
  let learned = playOpenGame(session);

  for (let run = 0; run < LEARN_PRACTICE_RUNS; run += 1) {
    learned = playOpenGame(play(learned, continueLearning()));
  }

  return learned;
};

/** Plays the first TREE drill (1.e4 e5 2.Nf3 Nc6) as White to its end. */
const playOpenGame = (session: ISession) => {
  return play(session, move('e2e4'), reply(), move('g1f3'), reply());
};

describe('session', () => {
  describe('startSession', () => {
    it('copies the drills with their chapter, numbered across chapters', () => {
      const other = createChapter('other', '1. d4 d5 *');
      const session = start([TREE, other]);

      expect(session.drills.map((drill) => [drill.id, drill.chapterId, drill.chapterName])).toEqual(
        [
          [0, 'tree', 'Chapter tree'],
          [1, 'tree', 'Chapter tree'],
          [2, 'other', 'Chapter other'],
        ],
      );
      expect(session.drills[0]!.plies).toBe(TREE.drills[0]!.plies);
    });

    it('makes one task per drill from the picked side', () => {
      const session = start([TREE], ETargetSide.Black);

      expect(session.tasks).toEqual([
        { id: 0, drill: session.drills[0], side: ESide.Black, done: false },
        { id: 1, drill: session.drills[1], side: ESide.Black, done: false },
      ]);
    });

    it('shares one drill between the tasks that train it from both sides', () => {
      const session = start([TREE], ETargetSide.Both);

      expect(session.tasks[0]!.drill).toBe(session.drills[0]);
      expect(session.tasks[1]!.drill).toBe(session.drills[0]);
    });

    it('makes two tasks per drill for Both, White and then Black', () => {
      const session = start([TREE], ETargetSide.Both);

      expect(session.tasks.map((task) => [task.id, task.drill.id, task.side])).toEqual([
        [0, 0, ESide.White],
        [1, 0, ESide.Black],
        [2, 1, ESide.White],
        [3, 1, ESide.Black],
      ]);
    });

    it('trains a one-sided chapter from its own side, whatever side is picked', () => {
      const white = createChapter('white', '1. e4 e5 *', ETargetSide.White);
      const session = start([white], ETargetSide.Black);

      expect(session.tasks.map((task) => task.side)).toEqual([ESide.White]);
    });

    it('starts with the first task in sequence mode', () => {
      const session = start([TREE]);

      expect(session.currentAttempt).toEqual({
        side: ESide.White,
        startFen: TREE.drills[0]!.startFen,
        candidateTasks: [0],
        completedTask: null,
        played: [],
        phase: EAttemptPhase.UserToMove,
        wrongMove: null,
        hint: null,
        learn: null,
      });
    });

    it('lets the app move first when the user plays Black', () => {
      expect(start([TREE], ETargetSide.Black).currentAttempt?.phase).toBe(EAttemptPhase.AppToMove);
    });

    it('shuffles the tasks once and numbers them in their new order', () => {
      const session = start([TREE], ETargetSide.Both, ESessionOrder.Shuffle, fixedRandom(0));

      expect(session.tasks.map((task) => task.id)).toEqual([0, 1, 2, 3]);
      expect(session.tasks.map((task) => [task.drill.id, task.side])).toEqual([
        [0, ESide.Black],
        [1, ESide.White],
        [1, ESide.Black],
        [0, ESide.White],
      ]);
    });

    it('ends at once with no drills', () => {
      expect(start([]).currentAttempt).toBeNull();
    });
  });

  describe('attempt events', () => {
    it('passes them to the current attempt', () => {
      const wrong = play(start([TREE]), move('e2e4'), reply(), move('d2d4'));

      expect(wrong.currentAttempt).toMatchObject({
        played: ['e2e4', 'e7e5'],
        phase: EAttemptPhase.Wrong,
        wrongMove: 'd2d4',
      });
      expect(play(wrong, retry()).currentAttempt?.phase).toBe(EAttemptPhase.UserToMove);
    });
  });

  describe('sequence order', () => {
    it('completes the task when its line ends, and marks it done', () => {
      const session = playOpenGame(start([TREE]));

      expect(session.currentAttempt).toMatchObject({
        phase: EAttemptPhase.Complete,
        completedTask: 0,
      });
      expect(session.tasks.map((task) => task.done)).toEqual([true, false]);
    });

    it('plays the completed task again on retry drill, leaving it done', () => {
      const session = play(playOpenGame(start([TREE])), retryDrill());

      expect(session.currentAttempt).toMatchObject({
        candidateTasks: [0],
        played: [],
        phase: EAttemptPhase.UserToMove,
      });
      expect(session.tasks[0]!.done).toBe(true);
    });

    it('goes on to the next task, then ends after the last one', () => {
      const second = play(playOpenGame(start([TREE])), nextDrill());
      expect(second.currentAttempt?.candidateTasks).toEqual([1]);

      const done = play(second, move('e2e4'), reply(), move('g1f3'));
      expect(done.currentAttempt).toMatchObject({
        phase: EAttemptPhase.Complete,
        completedTask: 1,
      });

      const ended = play(done, nextDrill());
      expect(ended.currentAttempt).toBeNull();
      expect(ended.tasks.every((task) => task.done)).toBe(true);
    });
  });

  describe('shuffle order', () => {
    it('makes every undone task with the same side and start position a candidate', () => {
      const fromFen = createChapter('fen', '[FEN "4k3/8/8/8/8/8/8/4K3 w - - 0 1"]\n\n1. Kd2 *');
      const session = start([fromFen, TREE], ETargetSide.Both, ESessionOrder.Shuffle);

      // 0.999 keeps the list order and picks the last undone task: a TREE drill as Black. The
      // other TREE drill as Black joins it; the FEN drill and the White tasks don't.
      expect(session.currentAttempt?.side).toBe(ESide.Black);
      expect(session.currentAttempt?.candidateTasks).toEqual([3, 5]);
      expect(session.tasks.filter((task) => task.side === ESide.Black)).toHaveLength(3);
    });

    it('narrows the candidates to those that agree with the app reply', () => {
      const session = start([TREE], ETargetSide.White, ESessionOrder.Shuffle);
      expect(session.currentAttempt?.candidateTasks).toEqual([0, 1]);

      const afterE4 = play(session, move('e2e4'));
      expect(afterE4.currentAttempt?.candidateTasks).toEqual([0, 1]);

      // The reply's number picks the candidate whose move the app plays.
      expect(play(afterE4, reply(0)).currentAttempt?.played.at(-1)).toBe('e7e5');
      expect(play(afterE4, reply(0)).currentAttempt?.candidateTasks).toEqual([0]);
      expect(play(afterE4, reply(0.999)).currentAttempt?.played.at(-1)).toBe('c7c5');
      expect(play(afterE4, reply(0.999)).currentAttempt?.candidateTasks).toEqual([1]);
    });

    it('completes the task the moves matched, leaving the others for later', () => {
      const session = play(
        start([TREE], ETargetSide.White, ESessionOrder.Shuffle),
        move('e2e4'),
        reply(0.999),
        move('g1f3'),
      );

      expect(session.currentAttempt).toMatchObject({
        phase: EAttemptPhase.Complete,
        completedTask: 1,
      });
      expect(session.tasks.map((task) => task.done)).toEqual([false, true]);
      expect(play(session, nextDrill()).currentAttempt?.candidateTasks).toEqual([0]);
    });

    it('completes a line that is the start of a longer one, keeping the longer one undone', () => {
      const short = createChapter('short', '1. e4 e5 *');
      const long = createChapter('long', '1. e4 e5 2. Nf3 *');
      const session = play(
        start([short, long], ETargetSide.White, ESessionOrder.Shuffle),
        move('e2e4'),
        reply(),
      );

      expect(session.currentAttempt).toMatchObject({
        phase: EAttemptPhase.Complete,
        completedTask: 0,
      });
      expect(session.tasks.map((task) => task.done)).toEqual([true, false]);

      const next = play(session, nextDrill());
      expect(next.currentAttempt).toMatchObject({ candidateTasks: [1], played: [] });
    });
  });

  describe('learn session', () => {
    it('starts each drill in the learning step, with the user’s move shown as an arrow', () => {
      const session = startLearning([TREE]);

      expect(session.currentAttempt).toMatchObject({
        candidateTasks: [0],
        learn: { step: ELearnStep.Learning, completedRuns: 0 },
        hint: { level: EHintLevel.Arrow, uci: 'e2e4' },
      });
      expect(play(session, move('e2e4'), reply()).currentAttempt?.hint).toEqual({
        level: EHintLevel.Arrow,
        uci: 'g1f3',
      });
    });

    it('goes on to practice after the learning step, without finishing the task', () => {
      const learned = playOpenGame(startLearning([TREE]));
      expect(learned.currentAttempt?.phase).toBe(EAttemptPhase.Complete);
      expect(learned.tasks[0]?.done).toBe(false);

      const practice = play(learned, continueLearning());
      expect(practice.currentAttempt).toMatchObject({
        played: [],
        hint: null,
        learn: { step: ELearnStep.Practice, completedRuns: 0 },
      });
    });

    it('counts practice runs, mistakes included, and finishes the task after the last', () => {
      const learned = playOpenGame(startLearning([TREE]));
      const firstRun = play(learned, continueLearning(), move('d2d4'), retry());
      expect(playOpenGame(firstRun).currentAttempt?.learn?.completedRuns).toBe(1);

      const done = learnOpenGame(startLearning([TREE]));
      expect(done.currentAttempt?.learn?.completedRuns).toBe(LEARN_PRACTICE_RUNS);
      expect(done.tasks[0]?.done).toBe(true);
      expect(play(done, nextDrill()).currentAttempt).toMatchObject({
        candidateTasks: [1],
        learn: { step: ELearnStep.Learning, completedRuns: 0 },
      });
    });

    it('learns the drill again on Retry drill', () => {
      const done = learnOpenGame(startLearning([TREE]));
      expect(play(done, retryDrill()).currentAttempt).toMatchObject({
        candidateTasks: [0],
        learn: { step: ELearnStep.Learning, completedRuns: 0 },
      });
    });

    it('goes back to the learning step on Show again, with the count at zero', () => {
      const practice = play(playOpenGame(startLearning([TREE])), continueLearning());
      const secondRun = play(playOpenGame(practice), continueLearning(), move('e2e4'));

      expect(play(secondRun, showAgain()).currentAttempt).toMatchObject({
        played: [],
        learn: { step: ELearnStep.Learning, completedRuns: 0 },
      });
    });

    it('marks a skipped task done and goes on to the next one', () => {
      const practice = play(playOpenGame(startLearning([TREE])), continueLearning());
      const skipped = play(practice, skip());

      expect(skipped.tasks.map((task) => task.done)).toEqual([true, false]);
      expect(skipped.currentAttempt?.candidateTasks).toEqual([1]);
    });

    it('plays each drill on its own in shuffle mode', () => {
      expect(startLearning([TREE], ESessionOrder.Shuffle).currentAttempt?.candidateTasks).toEqual([
        0,
      ]);
    });
  });

  describe('canStartLearning', () => {
    it('allows Learn in a training session once one line is left', () => {
      const session = start([TREE], ETargetSide.White, ESessionOrder.Shuffle);
      expect(canStartLearning(session)).toBe(false);

      const oneLineLeft = play(session, move('e2e4'), reply(0));
      expect(oneLineLeft.currentAttempt?.candidateTasks).toHaveLength(1);
      expect(canStartLearning(oneLineLeft)).toBe(true);
    });

    it('refuses it at the end of the drill, while learning and in a learn session', () => {
      const session = start([TREE]);
      expect(canStartLearning(playOpenGame(session))).toBe(false);
      expect(canStartLearning(play(session, learn()))).toBe(false);
      expect(canStartLearning(startLearning([TREE]))).toBe(false);
    });
  });

  describe('Learn in a training session', () => {
    const SHUFFLED = start([TREE], ETargetSide.White, ESessionOrder.Shuffle);
    const oneLineLeft = play(SHUFFLED, move('e2e4'), reply(0));

    it('learns the drill being played once one line is left, from its start', () => {
      expect(play(SHUFFLED, learn())).toBe(SHUFFLED);
      expect(play(oneLineLeft, learn()).currentAttempt).toMatchObject({
        candidateTasks: [0],
        played: [],
        learn: { step: ELearnStep.Learning, completedRuns: 0 },
      });
    });

    it('goes back to normal drills after the learned one', () => {
      const done = learnOpenGame(play(oneLineLeft, learn()));
      expect(done.tasks[0]?.done).toBe(true);

      expect(play(done, nextDrill()).currentAttempt?.learn).toBeNull();
      expect(play(done, retryDrill()).currentAttempt?.learn).toBeNull();
    });
  });

  describe('events out of phase', () => {
    const userToMove = start([TREE]);
    const appToMove = play(userToMove, move('e2e4'));
    const wrong = play(userToMove, move('d2d4'));
    const complete = playOpenGame(userToMove);
    const ended = play(complete, nextDrill(), move('e2e4'), reply(), move('g1f3'), nextDrill());

    const cases: [string, ISession, TSessionEvent][] = [
      ['a user move while the app moves', appToMove, move('e7e5')],
      ['a reply while the user moves', userToMove, reply()],
      ['a retry with no wrong move', userToMove, retry()],
      ['a user move after a wrong one', wrong, move('e2e4')],
      ['a retry drill before the end', userToMove, retryDrill()],
      ['a next drill before the end', appToMove, nextDrill()],
      ['a user move after the end of the drill', complete, move('a2a3')],
      ['any event once the session is over', ended, move('e2e4')],
      ['Show again outside practice', userToMove, showAgain()],
      ['Skip outside practice', userToMove, skip()],
      ['Continue outside learning', complete, continueLearning()],
      ['Learn after the end of the drill', complete, learn()],
    ];

    it.each(cases)('ignores %s', (_, session, event) => {
      expect(reduceSession(session, event)).toBe(session);
    });
  });
});
