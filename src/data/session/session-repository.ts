import type { ISession, ISessionDrill, ITask } from '@/core/training/types';

import type { MainlineDatabase } from '../database';
import { RepositoryError, ERepositoryErrorCode } from '../errors';
import { readRow, validateRow } from '../validate';
import { sessionDrillRecordSchema, sessionStateRecordSchema } from './session.schema';
import type {
  ISessionDrillRecord,
  ISessionLoadResult,
  ISessionStateRecord,
  TSessionState,
} from './session.types';

/**
 * Stores the one saved session in the session and sessionDrills tables. Make one per tab: it
 * remembers the last write it saw, so it can tell when another tab wrote the session in between.
 * Its operations run one at a time, in call order, so callers need not await one before the next.
 */
export class SessionRepository {
  /** The id of the one session row. */
  private static readonly ROW_ID = 'current' satisfies ISessionStateRecord['id'];
  /** The shape version every session row is written with. */
  private static readonly ROW_VERSION = 1 satisfies ISessionStateRecord['v'];

  /**
   * Tells whether the two tables fit together: drills indexed from 0 in order, and every task
   * pointing at one. What a single row must hold, its schema checks.
   */
  private static isConsistent(state: ISessionStateRecord, drills: readonly ISessionDrillRecord[]) {
    return (
      drills.every((drill, index) => drill.id === index) &&
      state.tasks.every((task) => task.drill < drills.length)
    );
  }

  /**
   * Converts a session into the state row's fields: the part that changes as it is played, with
   * each task keeping its drill's id.
   */
  private static toState(session: ISession): TSessionState {
    return {
      type: session.type,
      order: session.order,
      tasks: session.tasks.map((task) => ({
        id: task.id,
        drill: task.drill.id,
        side: task.side,
        done: task.done,
      })),
      current: session.currentAttempt,
    };
  }

  /** Converts a session drill into a sessionDrills row. */
  private static toDrillRecord(drill: ISessionDrill): ISessionDrillRecord {
    return {
      id: drill.id,
      chapterId: drill.chapterId,
      chapterName: drill.chapterName,
      key: drill.key,
      startFen: drill.startFen,
      plies: drill.plies,
    };
  }

  /**
   * Joins rows that passed isConsistent back into a session. Tasks of one drill share one drill
   * object, as the engine expects.
   */
  private static toSession(records: {
    state: ISessionStateRecord;
    drills: readonly ISessionDrillRecord[];
  }): ISession {
    const drills: ISessionDrill[] = records.drills.map((drill) => ({ ...drill }));

    const tasks: ITask[] = records.state.tasks.map((task) => {
      const drill = drills[task.drill];
      if (!drill) throw new Error(`Task ${task.id} points at a missing drill ${task.drill}.`);
      return { id: task.id, drill, side: task.side, done: task.done };
    });

    return {
      type: records.state.type,
      order: records.state.order,
      drills,
      tasks,
      currentAttempt: records.state.current,
    };
  }

  /** Reads both tables' rows; null if they are not a valid session. */
  private static readRecords(state: unknown, drillRows: readonly unknown[]) {
    const stateRow = readRow(sessionStateRecordSchema, state);
    if (!stateRow) return null;

    const drills: ISessionDrillRecord[] = [];

    for (const row of drillRows) {
      const drill = readRow(sessionDrillRecordSchema, row);
      if (!drill) return null;
      drills.push(drill);
    }

    return SessionRepository.isConsistent(stateRow, drills) ? { state: stateRow, drills } : null;
  }

  /** Creates the error a save throws once another tab has written the session. */
  private static conflictError() {
    return new RepositoryError(
      ERepositoryErrorCode.SessionConflict,
      'The session continues in another tab.',
    );
  }

  /**
   * Returns the next write's timestamp: always later than the last one, so another tab sees a
   * change even within one millisecond.
   */
  private static nextTimestamp(previous: number | null) {
    return Math.max(Date.now(), (previous ?? 0) + 1);
  }

  /** The updatedAt of the last row this tab read or wrote; null when it knows of none. */
  private knownUpdatedAt: number | null = null;
  /** Set once another tab took the session over: this tab no longer writes it. */
  private isBlocked = false;
  /** Settles when this tab's last operation has finished, whatever its outcome. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly db: MainlineDatabase) {}

  /**
   * Runs operations one at a time, in call order, each reporting failure as a RepositoryError: a
   * move and the app's reply can be saved without awaiting each other, and each save must check
   * the updatedAt the one before it wrote.
   */
  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.queue.then(() => this.db.run(operation));
    this.queue = result.catch(() => undefined);
    return result;
  }

  private async clearTables() {
    await Promise.all([this.db.session.clear(), this.db.sessionDrills.clear()]);
  }

  /**
   * Saves a new session, replacing any saved one. Throws RepositoryError: InvalidData,
   * StorageFull.
   */
  start(session: ISession): Promise<void> {
    return this.enqueue(async () => {
      const now = SessionRepository.nextTimestamp(this.knownUpdatedAt);

      const state = validateRow(sessionStateRecordSchema, {
        ...SessionRepository.toState(session),
        id: SessionRepository.ROW_ID,
        v: SessionRepository.ROW_VERSION,
        startedAt: now,
        updatedAt: now,
      });

      const drills = session.drills.map((drill) => {
        return validateRow(sessionDrillRecordSchema, SessionRepository.toDrillRecord(drill));
      });

      if (!SessionRepository.isConsistent(state, drills)) {
        throw new RepositoryError(
          ERepositoryErrorCode.InvalidData,
          'Refused to write a session whose drills and tasks do not match.',
        );
      }

      await this.db.transaction('rw', this.db.session, this.db.sessionDrills, async () => {
        await this.clearTables();
        await this.db.sessionDrills.bulkAdd(drills);
        await this.db.session.put(state);
      });

      this.knownUpdatedAt = now;
      this.isBlocked = false;
    });
  }

  /** Reads the saved session; one that cannot be read is deleted and reported as discarded. */
  load(): Promise<ISessionLoadResult> {
    return this.enqueue(async () => {
      const result = await this.db.transaction(
        'rw',
        this.db.session,
        this.db.sessionDrills,
        async () => {
          const state = await this.db.session.get(SessionRepository.ROW_ID);
          const drillRows = await this.db.sessionDrills.orderBy('id').toArray();

          if (!state) {
            // Drills without a state row are left over from nothing that can be resumed.
            if (drillRows.length > 0) await this.db.sessionDrills.clear();
            return { records: null, discarded: false };
          }

          const records = SessionRepository.readRecords(state, drillRows);
          if (records) return { records, discarded: false };

          await this.clearTables();
          return { records: null, discarded: true };
        },
      );

      this.knownUpdatedAt = result.records?.state.updatedAt ?? null;
      this.isBlocked = false;

      return {
        session: result.records && SessionRepository.toSession(result.records),
        discarded: result.discarded,
      };
    });
  }

  /**
   * Saves the session's new state; its drills are taken to be the ones it started with. Throws
   * RepositoryError SessionConflict if another tab wrote the session since this one last loaded,
   * started or saved it; later saves from this tab then throw too, until it loads or starts
   * again. Also throws InvalidData, StorageFull.
   */
  save(session: ISession): Promise<void> {
    return this.enqueue(async () => {
      if (this.isBlocked) throw SessionRepository.conflictError();

      const updatedAt = await this.db.transaction('rw', this.db.session, async () => {
        const current = await this.db.session.get(SessionRepository.ROW_ID);

        // Another tab wrote or ended the session since this one last saw it: saving now would
        // overwrite that tab's progress with this tab's older copy.
        if (!current || current.updatedAt !== this.knownUpdatedAt) {
          this.isBlocked = true;
          throw SessionRepository.conflictError();
        }

        const row = validateRow(sessionStateRecordSchema, {
          ...SessionRepository.toState(session),
          id: SessionRepository.ROW_ID,
          v: SessionRepository.ROW_VERSION,
          startedAt: current.startedAt,
          updatedAt: SessionRepository.nextTimestamp(current.updatedAt),
        });

        await this.db.session.put(row);
        return row.updatedAt;
      });

      this.knownUpdatedAt = updatedAt;
    });
  }

  /** Deletes the saved session. */
  clear(): Promise<void> {
    return this.enqueue(async () => {
      await this.db.transaction('rw', this.db.session, this.db.sessionDrills, () => {
        return this.clearTables();
      });

      this.knownUpdatedAt = null;
    });
  }
}
