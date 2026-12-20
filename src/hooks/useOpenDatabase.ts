import { useEffect, useState } from 'react';

import { RepositoryError, toRepositoryError } from '@/data/errors';
import { database } from '@/data/repositories';

/** The state of opening the database. */
export type TOpenDatabaseState =
  { status: 'opening' } | { status: 'open' } | { status: 'failed'; error: RepositoryError };

/**
 * Opens the database when the app starts, and tells when it is ready or why it failed. A failure
 * is a RepositoryError. Its code is Unavailable when site storage is blocked or missing.
 */
export function useOpenDatabase(): TOpenDatabaseState {
  const [state, setState] = useState<TOpenDatabaseState>({ status: 'opening' });

  useEffect(() => {
    // Dexie opens a database only once. A second call, as in Strict Mode, waits for the same open.
    database.open().then(
      () => setState({ status: 'open' }),
      (error: unknown) => setState({ status: 'failed', error: toRepositoryError(error) }),
    );
  }, []);

  return state;
}
