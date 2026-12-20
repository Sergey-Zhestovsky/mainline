import * as v from 'valibot';

import { ETargetSide } from '@/core/training/types';

import type { IChapterRecord } from './chapter.types';

/** The longest name allowed, counted in graphemes: an emoji or an accented letter counts as one. */
export const CHAPTER_NAME_MAX_GRAPHEMES = 80;

/**
 * A chapter name as the user typed it, put in the form it is saved in (NFC-normalized and
 * trimmed) and checked: not empty, not too long, one line of text.
 */
export const chapterNameSchema = v.pipe(
  v.string(),
  v.normalize('NFC'),
  v.trim(),
  v.nonEmpty(),
  v.maxGraphemes(CHAPTER_NAME_MAX_GRAPHEMES),
  // No control characters (line breaks and tabs among them) and no Unicode line or paragraph
  // separators.
  v.regex(/^[^\p{Cc}\p{Zl}\p{Zp}]*$/u),
);

const timestampSchema = v.pipe(v.number(), v.integer(), v.minValue(0));

const recordSchema = v.object({
  id: v.pipe(v.string(), v.nonEmpty()),
  name: chapterNameSchema,
  nameKey: v.pipe(v.string(), v.nonEmpty()),
  side: v.enum(ETargetSide),
  pgn: v.string(),
  drillCount: v.pipe(v.number(), v.integer(), v.minValue(1)),
  lineKeys: v.array(v.string()),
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
