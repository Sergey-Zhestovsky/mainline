import { Dexie, type EntityTable } from 'dexie';

import type { IChapterRecord } from './chapter/chapter.types';
import { toRepositoryError } from './errors';
import type { ISessionDrillRecord, ISessionStateRecord } from './session/session.types';
import type { TMetaRow } from './settings/settings.types';

/**
 * The app's IndexedDB database. The schema stays at version 1 until the app has a backend, so add
 * no new tables, indexes or versions before then.
 */
export class MainlineDatabase extends Dexie {
  /** One row per chapter. */
  declare chapters: EntityTable<IChapterRecord, 'id'>;
  /** The saved session's state: one row, rewritten after every move. */
  declare session: EntityTable<ISessionStateRecord, 'id'>;
  /** The saved session's drills: written once when the session starts. */
  declare sessionDrills: EntityTable<ISessionDrillRecord, 'id'>;
  /** Key-value rows, such as the settings. */
  declare meta: EntityTable<TMetaRow, 'key'>;

  /** Declares the schema. Dexie opens the database later, on first use. */
  constructor(name: string) {
    super(name);

    this.version(1).stores({
      chapters: 'id, &nameKey, side, createdAt, *lineKeys',
      session: 'id',
      sessionDrills: 'id',
      meta: 'key',
    });
  }

  /** Runs a read or a write and rethrows any error as a RepositoryError. */
  async run<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      throw toRepositoryError(error);
    }
  }
}
