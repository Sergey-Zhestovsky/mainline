import type { ESide } from '@/core/chess/types';
import type { IPly } from '@/core/pgn/types';
import type { ESessionOrder, ESessionType, IAttempt, ISession } from '@/core/training/types';

/** One row of the sessionDrills table. It holds a drill of the saved session as it was at start. */
export interface ISessionDrillRecord {
  /** Index in the session's drills, from 0. */
  id: number;
  chapterId: string;
  /** The chapter's name at start. A rename doesn't change a running session. */
  chapterName: string;
  /** The drill's line key. */
  key: string;
  startFen: string;
  plies: readonly IPly[];
}

/** One task of the saved session. */
export interface ISessionTaskRecord {
  /** Index in the session's tasks, from 0. */
  id: number;
  /** The id of the task's drill. */
  drill: number;
  side: ESide;
  done: boolean;
}

/** What the repository adds to the session row. */
export interface ISessionStateRecordMeta {
  /** There is one saved session, always under this id. */
  id: 'current';
  /** The row's shape version. A row of another version isn't read. */
  v: 1;
  /** Epoch ms when the session started. */
  startedAt: number;
  /** Epoch ms of the last write. */
  updatedAt: number;
  /**
   * A new random id on every write. It tells a tab whether another tab wrote since. A timestamp
   * can't, because two tabs can write in the same millisecond.
   */
  writeId: string;
}

/**
 * The one row of the session table. It holds the part of a session that changes during play, and
 * is rewritten after every move.
 */
export interface ISessionStateRecord extends ISessionStateRecordMeta {
  type: ESessionType;
  order: ESessionOrder;
  /** The play order in sequence mode. */
  tasks: ISessionTaskRecord[];
  /** The attempt being played. Null once every task is done. */
  current: IAttempt | null;
}

/** A session's state as the caller saves it. The repository adds the rest of the row. */
export type TSessionState = Omit<ISessionStateRecord, keyof ISessionStateRecordMeta>;

/** How far the saved session got. */
export interface ISavedSessionProgress {
  /** Tasks done. */
  done: number;
  /** Tasks in the session. */
  total: number;
}

/**
 * The result of a progress read. It is the progress, `'unreadable'` if the saved row fails its
 * schema, or null if no session is saved. The next load discards an unreadable row.
 */
export type TSavedSessionProgress = ISavedSessionProgress | 'unreadable' | null;

export interface ISessionLoadResult {
  /** The saved session. Null if there is none or it was discarded. */
  session: ISession | null;
  /** True when the saved session couldn't be read and was deleted. */
  discarded: boolean;
}
