import type { ISession, ISessionDrill, ITask } from '@/core/training/types';

import type { MainlineDatabase } from '../database';
import { RepositoryError, ERepositoryErrorCode } from '../errors';
import { readRow, validateRow } from '../validate';
import { sessionDrillRecordSchema, sessionStateRecordSchema } from './session.schema';
import type {
  ISessionDrillRecord,
  ISessionLoadResult,
  ISessionStateRecord,
  TSavedSessionProgress,
  TSessionState,
} from './session.types';

/**
 * Stores the one saved session in the session and sessionDrills tables. Make one per tab. It
 * remembers its last write, so it can tell when another tab changed the session. Operations run
 * one at a time in call order, so callers don't need to await each one.
 */
export class SessionRepository {
  /** The id of the one session row. */
  private static readonly ROW_ID = 'current' satisfies ISessionStateRecord['id'];
  /** The shape version every session row is written with. */
  private static readonly ROW_VERSION = 1 satisfies ISessionStateRecord['v'];

  /**
   * Checks that the two tables fit together. Drills are numbered from 0 in order, and every task
   * points to one of them. The schema checks each row on its own.
   */
  private static isConsistent(state: ISessionStateRecord, drills: readonly ISessionDrillRecord[]) {
    return (
      drills.every((drill, index) => drill.id === index) &&
      state.tasks.every((task) => task.drill < drills.length)
    );
  }

  /**
   * Converts a session into the state row's fields, the parts that change during play. Each task
   * keeps its drill's id.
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

  /** Reads both tables' rows, or returns null if they aren't a valid session. */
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

  /** The writeId of the last row this tab read or wrote. Null when it knows of none. */
  private knownWriteId: string | null = null;
  /** Set once another tab took over the session. This tab then stops writing it. */
  private isBlocked = false;
  /** Settles when this tab's last operation has finished, whatever its outcome. */
  private queue: Promise<unknown> = Promise.resolve();
  /** Called each time load() deletes an unreadable session. */
  private readonly discardListeners = new Set<() => void>();
  /** Set when a discard happened while nobody listened. The next listener hears about it. */
  private hasUnheardDiscard = false;

  constructor(private readonly db: MainlineDatabase) {}

  /**
   * Runs operations one at a time, in call order, and reports failures as RepositoryError. This
   * lets a move and the app's reply be saved without awaiting each other. Each save must check the
   * writeId that the save before it wrote.
   */
  private async enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.queue.then(() => this.db.run(operation));
    this.queue = result.catch(() => undefined);
    return result;
  }

  /** Tells the listeners that a session was discarded, or saves the news for the first one. */
  private notifyDiscard() {
    if (this.discardListeners.size === 0) {
      this.hasUnheardDiscard = true;
      return;
    }

    for (const listener of this.discardListeners) listener();
  }

  private async clearTables() {
    await Promise.all([this.db.session.clear(), this.db.sessionDrills.clear()]);
  }

  /**
   * Saves a new session, replacing any saved one. Throws RepositoryError with InvalidData or
   * StorageFull.
   */
  async start(session: ISession): Promise<void> {
    return this.enqueue(async () => {
      const now = Date.now();

      const state = validateRow(sessionStateRecordSchema, {
        ...SessionRepository.toState(session),
        id: SessionRepository.ROW_ID,
        v: SessionRepository.ROW_VERSION,
        startedAt: now,
        updatedAt: now,
        writeId: crypto.randomUUID(),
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

      this.knownWriteId = state.writeId;
      this.isBlocked = false;
    });
  }

  /** Reads the saved session. An unreadable one is deleted and reported as discarded. */
  async load(): Promise<ISessionLoadResult> {
    return this.enqueue(async () => {
      const result = await this.db.transaction(
        'rw',
        this.db.session,
        this.db.sessionDrills,
        async () => {
          const state = await this.db.session.get(SessionRepository.ROW_ID);
          const drillRows = await this.db.sessionDrills.orderBy('id').toArray();

          if (!state) {
            // Drills without a state row are leftovers with nothing to resume.
            if (drillRows.length > 0) await this.db.sessionDrills.clear();
            return { records: null, discarded: false };
          }

          const records = SessionRepository.readRecords(state, drillRows);
          if (records) return { records, discarded: false };

          await this.clearTables();
          return { records: null, discarded: true };
        },
      );

      this.knownWriteId = result.records?.state.writeId ?? null;
      this.isBlocked = false;
      if (result.discarded) this.notifyDiscard();

      return {
        session: result.records && SessionRepository.toSession(result.records),
        discarded: result.discarded,
      };
    });
  }

  /**
   * Calls the listener each time load() deletes an unreadable session. If that happened before
   * anyone listened, such as when a route loader runs before the app mounts, it calls the listener
   * right away. Returns the function that stops listening.
   */
  onDiscard(listener: () => void) {
    this.discardListeners.add(listener);

    if (this.hasUnheardDiscard) {
      this.hasUnheardDiscard = false;
      listener();
    }

    return () => {
      this.discardListeners.delete(listener);
    };
  }

  /**
   * Reads how far the saved session got, from its state row alone. It can run inside a live query.
   * Returns `'unreadable'` if the row is corrupt or in an older format. `load()` then deletes it.
   */
  async readProgress(): Promise<TSavedSessionProgress> {
    return this.db.run(async () => {
      const row = await this.db.session.get(SessionRepository.ROW_ID);
      if (!row) return null;

      const state = readRow(sessionStateRecordSchema, row);
      if (!state) return 'unreadable';

      return { done: state.tasks.filter((task) => task.done).length, total: state.tasks.length };
    });
  }

  /**
   * Saves the session's new state. Its drills are assumed to be the ones it started with. Throws
   * RepositoryError SessionConflict if another tab wrote the session since this tab last loaded,
   * started or saved it. Later saves from this tab then throw too, until it loads or starts again.
   * Also throws InvalidData or StorageFull.
   */
  async save(session: ISession): Promise<void> {
    return this.enqueue(async () => {
      if (this.isBlocked) throw SessionRepository.conflictError();

      const writeId = await this.db.transaction('rw', this.db.session, async () => {
        const current = await this.db.session.get(SessionRepository.ROW_ID);

        // Another tab wrote or ended the session since this tab last saw it. Saving now would
        // overwrite that tab's progress with this tab's older copy.
        if (!current || current.writeId !== this.knownWriteId) {
          this.isBlocked = true;
          throw SessionRepository.conflictError();
        }

        const row = validateRow(sessionStateRecordSchema, {
          ...SessionRepository.toState(session),
          id: SessionRepository.ROW_ID,
          v: SessionRepository.ROW_VERSION,
          startedAt: current.startedAt,
          // Never earlier than the last write, even if the clock was turned back.
          updatedAt: Math.max(Date.now(), current.updatedAt),
          writeId: crypto.randomUUID(),
        });

        await this.db.session.put(row);
        return row.writeId;
      });

      this.knownWriteId = writeId;
    });
  }

  /** Deletes the saved session. */
  async clear(): Promise<void> {
    return this.enqueue(async () => {
      await this.db.transaction('rw', this.db.session, this.db.sessionDrills, () => {
        return this.clearTables();
      });

      this.knownWriteId = null;
    });
  }
}
