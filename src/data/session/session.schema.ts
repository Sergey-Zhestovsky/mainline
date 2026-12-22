import * as v from 'valibot';

import { ESide } from '@/core/chess/types';
import { EShapeColor } from '@/core/pgn/types';
import {
  EAttemptPhase,
  EHintLevel,
  ELearnStep,
  ESessionOrder,
  ESessionType,
} from '@/core/training/types';

import type { ISessionDrillRecord, ISessionStateRecord } from './session.types';

const indexSchema = v.pipe(v.number(), v.integer(), v.minValue(0));
const timestampSchema = v.pipe(v.number(), v.integer(), v.minValue(0));

const shapeSchema = v.object({
  from: v.string(),
  to: v.nullable(v.string()),
  color: v.enum(EShapeColor),
});

const plySchema = v.object({
  san: v.string(),
  uci: v.string(),
  color: v.enum(ESide),
  nags: v.array(v.number()),
  comment: v.nullable(v.string()),
  shapes: v.array(shapeSchema),
});

/** A sessionDrills row as read back from storage. */
export const sessionDrillRecordSchema: v.GenericSchema<ISessionDrillRecord> = v.object({
  id: indexSchema,
  chapterId: v.string(),
  chapterName: v.string(),
  key: v.string(),
  startFen: v.string(),
  plies: v.array(plySchema),
});

const attemptSchema = v.object({
  side: v.enum(ESide),
  startFen: v.string(),
  candidateTasks: v.array(indexSchema),
  completedTask: v.nullable(indexSchema),
  played: v.array(v.string()),
  phase: v.enum(EAttemptPhase),
  wrongMove: v.nullable(v.string()),
  hint: v.nullable(v.object({ level: v.enum(EHintLevel), uci: v.string() })),
  learn: v.nullable(
    v.object({
      step: v.enum(ELearnStep),
      completedRuns: indexSchema,
    }),
  ),
});

const taskRecordSchema = v.object({
  id: indexSchema,
  drill: indexSchema,
  side: v.enum(ESide),
  done: v.boolean(),
});

/**
 * The session row as read back from storage. It fails a row of another shape version. It also
 * fails tasks not numbered from 0 in order, and an attempt that points to a missing task.
 */
export const sessionStateRecordSchema: v.GenericSchema<ISessionStateRecord> = v.pipe(
  v.object({
    id: v.literal('current'),
    v: v.literal(1),
    type: v.enum(ESessionType),
    order: v.enum(ESessionOrder),
    startedAt: timestampSchema,
    updatedAt: timestampSchema,
    writeId: v.pipe(v.string(), v.nonEmpty()),
    tasks: v.array(taskRecordSchema),
    current: v.nullable(attemptSchema),
  }),
  v.check(({ tasks, current }) => {
    const isTaskId = (id: number) => id < tasks.length;

    return (
      tasks.every((task, index) => task.id === index) &&
      (!current ||
        (current.candidateTasks.every(isTaskId) &&
          (current.completedTask === null || isTaskId(current.completedTask))))
    );
  }, 'Tasks must be indexed from 0 in order, and the attempt must point at tasks that exist.'),
);
