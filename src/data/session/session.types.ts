import type { ESide, IPly } from '@/core/pgn/types';
import type { ESessionOrder, ESessionType, IAttempt, ISession } from '@/core/training/types';

/** One row of the sessionDrills table: a drill of the saved session, as it was at start. */
export interface ISessionDrillRecord {
  /** Index in the session's drills, from 0. */
  id: number;
  chapterId: string;
  /** The chapter's name at start; a rename does not change a running session. */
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
  /** The shape version of the row; a row of another version is not read. */
  v: 1;
  /** Epoch ms when the session started. */
  startedAt: number;
  /** Epoch ms of the last write; tells this tab whether another one wrote since. */
  updatedAt: number;
}

/**
 * The one row of the session table: the part of a session that changes as it is played,
 * rewritten after every move.
 */
export interface ISessionStateRecord extends ISessionStateRecordMeta {
  type: ESessionType;
  order: ESessionOrder;
  /** The play order in sequence mode. */
  tasks: ISessionTaskRecord[];
  /** The attempt being played; null once every task is done. */
  current: IAttempt | null;
}

/** A session's state as the caller saves it: the row without what the repository adds to it. */
export type TSessionState = Omit<ISessionStateRecord, keyof ISessionStateRecordMeta>;

export interface ISessionLoadResult {
  /** The saved session; null if there is none, or it was discarded. */
  session: ISession | null;
  /** The saved session could not be read and was deleted. */
  discarded: boolean;
}
