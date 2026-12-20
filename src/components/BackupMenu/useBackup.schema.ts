import * as v from 'valibot';

import { ETargetSide } from '@/core/training/types';
import { chapterNameSchema } from '@/data/chapter/chapter-name';
import { storedSettingsSchema } from '@/data/settings/settings.schema';

/** The value of a backup file's `format` field. */
export const BACKUP_FORMAT = 'chess-drill-backup';

/** The newest backup format version this app reads and the one it writes. */
export const BACKUP_VERSION = 1;

/**
 * The fields that mark a backup file. They are read first, so a newer version is refused before
 * anything else.
 */
export const backupHeaderSchema = v.object({
  format: v.literal(BACKUP_FORMAT),
  version: v.pipe(v.number(), v.integer(), v.minValue(1)),
});

/**
 * The rest of a backup file. Settings fall back to their defaults field by field, so an older
 * backup still reads. Chapters are checked one by one, so an error can name the chapter.
 */
export const backupBodySchema = v.object({
  settings: storedSettingsSchema,
  chapters: v.array(v.unknown()),
});

const timestampSchema = v.pipe(v.string(), v.isoTimestamp());

/**
 * One chapter of a backup file. A missing id or date is filled in on restore. Unknown fields are
 * dropped.
 */
export const backupChapterSchema = v.object({
  id: v.optional(v.pipe(v.string(), v.nonEmpty())),
  name: chapterNameSchema,
  side: v.enum(ETargetSide),
  pgn: v.string(),
  createdAt: v.optional(timestampSchema),
  updatedAt: v.optional(timestampSchema),
});
