import * as v from 'valibot';

import { ETargetSide } from '@/core/training/types';

import { chapterNameSchema } from './chapter-name';
import type { IChapterRecord } from './chapter.types';

/** A square's name, such as "e4". */
const squareSchema = v.pipe(v.string(), v.regex(/^[a-h][1-8]$/));

const previewSchema = v.object({
  fen: v.pipe(v.string(), v.nonEmpty()),
  lastMove: v.nullable(v.tuple([squareSchema, squareSchema])),
});

const timestampSchema = v.pipe(v.number(), v.integer(), v.minValue(0));

const recordSchema = v.object({
  id: v.pipe(v.string(), v.nonEmpty()),
  name: chapterNameSchema,
  nameKey: v.pipe(v.string(), v.nonEmpty()),
  side: v.enum(ETargetSide),
  pgn: v.string(),
  drillCount: v.pipe(v.number(), v.integer(), v.minValue(1)),
  lineKeys: v.array(v.string()),
  preview: previewSchema,
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});

/** A chapters row as read back from storage. Unknown fields are dropped. */
export const chapterRecordSchema: v.GenericSchema<IChapterRecord> = recordSchema;

/** A chapters row before its name key is derived from the checked name. */
export const chapterWriteSchema: v.GenericSchema<Omit<IChapterRecord, 'nameKey'>> = v.omit(
  recordSchema,
  ['nameKey'],
);
