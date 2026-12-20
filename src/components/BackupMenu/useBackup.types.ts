import type { ETargetSide } from '@/core/training/types';
import type { TChapterRestore } from '@/data/chapter/chapter.types';
import type { ISettings } from '@/data/settings/settings.types';

/** A chapter as a backup file holds it: its source data only, with dates as ISO strings. */
export interface IBackupChapter {
  id: string;
  name: string;
  side: ETargetSide;
  pgn: string;
  createdAt: string;
  updatedAt: string;
}

/** A backup file: every chapter as PGN, and the settings. */
export interface IBackupFile {
  /** Marks the file as a backup of this app. */
  format: string;
  /** The file format's version. A newer one than the app knows is refused. */
  version: number;
  /** When the backup was made, as an ISO string. */
  exportedAt: string;
  /** The version of the app that made it. */
  appVersion: string;
  settings: ISettings;
  chapters: IBackupChapter[];
}

/** Every chapter and the settings, as a restore writes them: chapters with their derived fields. */
export interface IBackupContent {
  chapters: TChapterRestore[];
  settings: ISettings;
}

export enum EBackupErrorCode {
  /** The file is not JSON, or not a backup of this app. */
  NotBackup = 'notBackup',
  /** The backup was made by a newer version of the app, with a format this one doesn't know. */
  NewerVersion = 'newerVersion',
  /** A chapter is missing a field, has an invalid name or side, or its PGN can't be read. */
  InvalidChapter = 'invalidChapter',
  /** Two chapters have the same name, compared without case. */
  DuplicateName = 'duplicateName',
}

/** Why a backup can't be restored. */
export interface IBackupError {
  code: EBackupErrorCode;
  /** The invalid chapter's place in the backup, counting from 1. */
  position?: number;
  /** The name of the invalid or duplicate chapter, when it has one. */
  chapterName?: string;
  /** Why the invalid chapter's PGN can't be read, ready to show. */
  problem?: string;
}

export type TBackupReadResult =
  { ok: true; content: IBackupContent } | { ok: false; error: IBackupError };

/** The actions useBackup gives to save and restore a backup. */
export interface IUseBackupResult {
  /** Saves every chapter and the settings as a JSON file through the browser's download. */
  exportBackup: () => Promise<void>;
  /**
   * Reads a backup file's text and checks all of it, rebuilding each chapter's derived fields, so
   * a restore can't fail halfway on bad data. Writes nothing.
   */
  readBackup: (text: string) => Promise<TBackupReadResult>;
  /**
   * Replaces every chapter and the settings with a backup's, keeping the saved session. Throws
   * RepositoryError (InvalidData, StorageFull).
   */
  restoreBackup: (content: IBackupContent) => Promise<void>;
}
