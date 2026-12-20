import { ESide } from '@/core/pgn/types';

import { isAttemptEvent, isLearnDone, reduceAttempt, startAttempt } from './attempt';
import {
  EAttemptPhase,
  ELearnStep,
  ESessionOrder,
  ESessionType,
  ETargetSide,
  type IAttempt,
  type ILearnProgress,
  type ISession,
  type ISessionDrill,
  type ISessionStartInput,
  type ITask,
  type TCandidateLines,
  type TSessionEvent,
} from './types';
import { pickItem } from './utils';

/** Cuts a FEN to its first four fields, so move counters don't make two positions differ. */
const trimFenCounters = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

/** Lists the sides a chapter's drills are trained from. */
const listTaskSides = (chapterSide: ETargetSide, sidePick: ETargetSide): ESide[] => {
  const side = chapterSide === ETargetSide.Both ? sidePick : chapterSide;
  if (side === ETargetSide.Both) return [ESide.White, ESide.Black];
  return [side === ETargetSide.White ? ESide.White : ESide.Black];
};

/** Shuffles the tasks (Fisher–Yates) and numbers them again in their new order. */
const shuffleTasks = (tasks: readonly ITask[], random: () => number): ITask[] => {
  const shuffled = [...tasks];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const task = shuffled[index]!;
    shuffled[index] = shuffled[other]!;
    shuffled[other] = task;
  }

  return shuffled.map((task, id) => ({ ...task, id }));
};

/** Collects the plies of each candidate task's drill, by task id. */
const buildCandidateLines = (session: ISession, taskIds: readonly number[]): TCandidateLines => {
  return new Map(taskIds.map((id) => [id, session.tasks[id]!.drill.plies]));
};

/** Creates a drill's starting progress. It begins at the learning step with no practice runs. */
const createLearnProgress = (): ILearnProgress => ({
  step: ELearnStep.Learning,
  completedRuns: 0,
});

/**
 * Starts an attempt that may complete any of the candidate tasks. By default a learn session
 * learns each drill and a training session plays it from memory.
 */
const createAttempt = (
  session: ISession,
  candidateTasks: number[],
  learn = session.type === ESessionType.Learn ? createLearnProgress() : null,
): IAttempt => {
  const { side, drill } = session.tasks[candidateTasks[0]!]!;
  const lines = buildCandidateLines(session, candidateTasks);
  return startAttempt(candidateTasks, side, drill.startFen, lines, learn);
};

/** Marks a task done. */
const markTaskDone = (tasks: readonly ITask[], taskId: number) => {
  return tasks.map((task) => (task.id === taskId ? { ...task, done: true } : task));
};

/**
 * Starts an attempt on the next undone task, or ends the session when none is left. In shuffle
 * mode, a random undone task sets the side. Every undone task with that side and start position is
 * a candidate. A learn session plays each drill on its own, in list order. Shuffle only changed
 * that order.
 */
const startNextAttempt = (session: ISession, random: number): ISession => {
  const undoneTasks = session.tasks.filter((task) => !task.done);
  if (undoneTasks.length === 0) return { ...session, currentAttempt: null };

  if (session.order === ESessionOrder.Sequence || session.type === ESessionType.Learn) {
    return { ...session, currentAttempt: createAttempt(session, [undoneTasks[0]!.id]) };
  }

  const picked = pickItem(undoneTasks, random);
  const startFen = trimFenCounters(picked.drill.startFen);
  const candidates = undoneTasks.filter((task) => {
    if (task.side !== picked.side) return false;
    return trimFenCounters(task.drill.startFen) === startFen;
  });

  return {
    ...session,
    currentAttempt: createAttempt(
      session,
      candidates.map((task) => task.id),
    ),
  };
};

/**
 * Tells whether Learn can start on the drill being played. It can in a training session, while
 * the drill is played and only one line is left.
 */
export const canStartLearning = (session: ISession) => {
  const attempt = session.currentAttempt;
  if (session.type === ESessionType.Learn || !attempt || attempt.learn) return false;
  return attempt.candidateTasks.length === 1 && attempt.phase !== EAttemptPhase.Complete;
};

/**
 * Starts a session: one task per drill and side, in drill order. A drill trained from both sides
 * is played as White and then right away as Black. Shuffle mode shuffles the tasks once. The
 * first attempt starts at once.
 */
export const startSession = (input: ISessionStartInput, random: () => number): ISession => {
  const drills: ISessionDrill[] = [];
  const tasks: ITask[] = [];

  for (const chapter of input.chapters) {
    const sides = listTaskSides(chapter.side, input.sidePick);

    for (const drill of chapter.drills) {
      const sessionDrill: ISessionDrill = {
        ...drill,
        id: drills.length,
        chapterId: chapter.id,
        chapterName: chapter.name,
      };

      drills.push(sessionDrill);

      for (const side of sides) {
        tasks.push({ id: tasks.length, drill: sessionDrill, side, done: false });
      }
    }
  }

  const session: ISession = {
    type: input.type,
    order: input.order,
    drills: drills,
    tasks: input.order === ESessionOrder.Shuffle ? shuffleTasks(tasks, random) : tasks,
    currentAttempt: null,
  };

  return startNextAttempt(session, random());
};

/**
 * Applies an event to a session. Attempt events go to the current attempt. When it completes, its
 * task is marked done. A drill being learned is done only after its last practice run. An event
 * that doesn't fit the phase leaves the session unchanged.
 */
export const reduceSession = (session: ISession, event: TSessionEvent): ISession => {
  const attempt = session.currentAttempt;
  if (!attempt) return session;

  if (isAttemptEvent(event)) {
    const lines = buildCandidateLines(session, attempt.candidateTasks);
    const nextAttempt = reduceAttempt(attempt, event, lines);
    if (nextAttempt === attempt) return session;

    const completed = nextAttempt.completedTask;

    if (completed === null || !isLearnDone(nextAttempt)) {
      return { ...session, currentAttempt: nextAttempt };
    }

    return {
      ...session,
      tasks: markTaskDone(session.tasks, completed),
      currentAttempt: nextAttempt,
    };
  }

  // A drill being learned has one candidate.
  const taskId = attempt.candidateTasks[0]!;

  switch (event.type) {
    case 'learn': {
      if (!canStartLearning(session)) return session;
      return {
        ...session,
        currentAttempt: createAttempt(session, [taskId], createLearnProgress()),
      };
    }

    case 'showAgain': {
      if (attempt.learn?.step !== ELearnStep.Practice || isLearnDone(attempt)) return session;
      return {
        ...session,
        currentAttempt: createAttempt(session, [taskId], createLearnProgress()),
      };
    }

    case 'skip': {
      if (attempt.learn?.step !== ELearnStep.Practice || isLearnDone(attempt)) return session;
      const skipped = { ...session, tasks: markTaskDone(session.tasks, taskId) };
      return startNextAttempt(skipped, event.random);
    }

    case 'continueLearning': {
      if (attempt.phase !== EAttemptPhase.Complete || isLearnDone(attempt)) return session;
      const practice = { step: ELearnStep.Practice, completedRuns: attempt.learn!.completedRuns };
      return { ...session, currentAttempt: createAttempt(session, [taskId], practice) };
    }

    case 'retryDrill': {
      if (attempt.phase !== EAttemptPhase.Complete || !isLearnDone(attempt)) return session;
      if (attempt.completedTask === null) return session;
      return { ...session, currentAttempt: createAttempt(session, [attempt.completedTask]) };
    }

    case 'nextDrill': {
      if (attempt.phase !== EAttemptPhase.Complete || !isLearnDone(attempt)) return session;
      return startNextAttempt(session, event.random);
    }
  }
};
