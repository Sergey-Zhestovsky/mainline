import * as v from 'valibot';

import { summarizePgn } from '@/core/pgn/pgn-summary';
import { replaceAllData } from '@/data/backup';
import { toChapterNameKey } from '@/data/chapter/chapter-name';
import type { TChapterRestore } from '@/data/chapter/chapter.types';
import { chapterRepository, settingsRepository } from '@/data/repositories';
import { downloadFile } from '@/utils/download-file';

import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  backupBodySchema,
  backupChapterSchema,
  backupHeaderSchema,
} from './useBackup.schema';
import {
  EBackupErrorCode,
  type IBackupContent,
  type IBackupError,
  type IBackupFile,
  type IUseBackupResult,
  type TBackupReadResult,
} from './useBackup.types';

/** One chapter of a backup, read and rebuilt; or why it can't be restored. */
type TChapterReadResult =
  { ok: true; chapter: TChapterRestore } | { ok: false; error: IBackupError };

/** Writes a date as YYYY-MM-DD in local time, for a file name. */
const formatFileDate = (date: Date) => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

/**
 * Builds a backup of every readable chapter and the settings. It holds source data only: each
 * chapter's derived fields are rebuilt on restore, so a change to how drills are split never
 * breaks an old backup.
 */
const buildBackupFile = async (): Promise<IBackupFile> => {
  const [{ chapters }, settings] = await Promise.all([
    chapterRepository.list(),
    settingsRepository.get(),
  ]);

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    appVersion: __APP_VERSION__,
    settings,
    chapters: chapters.map((chapter) => {
      return {
        id: chapter.id,
        name: chapter.name,
        side: chapter.side,
        pgn: chapter.pgn,
        createdAt: new Date(chapter.createdAt).toISOString(),
        updatedAt: new Date(chapter.updatedAt).toISOString(),
      };
    }),
  };
};

/** Parses JSON text; undefined if it isn't JSON. */
const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
};

/** Reads the name of a chapter that failed its schema, if it has a usable one. */
const readRawName = (chapter: unknown) => {
  if (typeof chapter !== 'object' || chapter === null || !('name' in chapter)) return undefined;
  return typeof chapter.name === 'string' && chapter.name.trim() ? chapter.name : undefined;
};

/**
 * Reads one chapter of a backup and rebuilds its derived fields from its PGN. A missing date
 * becomes `now`; the last change is never before the import.
 */
const readChapter = async (
  raw: unknown,
  index: number,
  now: number,
): Promise<TChapterReadResult> => {
  const position = index + 1;
  const parsed = v.safeParse(backupChapterSchema, raw);

  if (!parsed.success) {
    const error = {
      code: EBackupErrorCode.InvalidChapter,
      position,
      chapterName: readRawName(raw),
    };
    return { ok: false, error };
  }

  const chapter = parsed.output;
  const result = await summarizePgn(chapter.pgn);

  if (!result.ok) {
    const error = {
      code: EBackupErrorCode.InvalidChapter,
      position,
      chapterName: chapter.name,
      problem: result.error.message,
    };

    return { ok: false, error };
  }

  const createdAt = chapter.createdAt ? Date.parse(chapter.createdAt) : now;
  const updatedAt = chapter.updatedAt ? Date.parse(chapter.updatedAt) : createdAt;

  return {
    ok: true,
    chapter: {
      id: chapter.id ?? crypto.randomUUID(),
      name: chapter.name,
      side: chapter.side,
      pgn: chapter.pgn,
      ...result.summary,
      createdAt,
      updatedAt: Math.max(createdAt, updatedAt),
    },
  };
};

/** Finds the first chapter whose name another one already has, compared without case. */
const findDuplicateName = (chapters: readonly TChapterRestore[]) => {
  const keys = new Set<string>();

  for (const chapter of chapters) {
    const key = toChapterNameKey(chapter.name);
    if (keys.has(key)) return chapter.name;
    keys.add(key);
  }

  return undefined;
};

/** Gives a new id to each chapter whose id an earlier one already has. */
const makeIdsUnique = (chapters: readonly TChapterRestore[]) => {
  const ids = new Set<string>();

  return chapters.map((chapter) => {
    const id = ids.has(chapter.id) ? crypto.randomUUID() : chapter.id;
    ids.add(id);
    return id === chapter.id ? chapter : { ...chapter, id };
  });
};

/** Reads a backup file's text into what a restore writes, or the first reason it can't be. */
const readBackupText = async (text: string): Promise<TBackupReadResult> => {
  const json = parseJson(text);
  const header = v.safeParse(backupHeaderSchema, json);
  if (!header.success) return { ok: false, error: { code: EBackupErrorCode.NotBackup } };

  if (header.output.version > BACKUP_VERSION) {
    return { ok: false, error: { code: EBackupErrorCode.NewerVersion } };
  }

  const body = v.safeParse(backupBodySchema, json);
  if (!body.success) return { ok: false, error: { code: EBackupErrorCode.NotBackup } };

  const now = Date.now();
  const results = await Promise.all(
    body.output.chapters.map((chapter, index) => readChapter(chapter, index, now)),
  );

  const chapters: TChapterRestore[] = [];

  for (const result of results) {
    if (!result.ok) return result;
    chapters.push(result.chapter);
  }

  const duplicateName = findDuplicateName(chapters);

  if (duplicateName !== undefined) {
    const error = { code: EBackupErrorCode.DuplicateName, chapterName: duplicateName };
    return { ok: false, error };
  }

  return {
    ok: true,
    content: { chapters: makeIdsUnique(chapters), settings: body.output.settings },
  };
};

/** Gives the actions that export a backup, and read and restore one. */
export function useBackup(): IUseBackupResult {
  const exportBackup = async () => {
    const backup = await buildBackupFile();
    const fileName = `mainline-backup-${formatFileDate(new Date())}.json`;
    downloadFile(fileName, JSON.stringify(backup, null, 2), 'application/json');
  };

  const restoreBackup = (content: IBackupContent) => {
    return replaceAllData(content.chapters, content.settings);
  };

  return { exportBackup, readBackup: readBackupText, restoreBackup };
}
