export enum ERepositoryErrorCode {
  /** Another chapter already has this name, compared without case. */
  DuplicateName = 'duplicateName',
  /** No chapter has this id. */
  NotFound = 'notFound',
  /** A row failed its schema before it was written: a bug in the caller, not in stored data. */
  InvalidData = 'invalidData',
  /** The browser refused the write: the site's storage is full. */
  StorageFull = 'storageFull',
  /** Another tab wrote the saved session since this tab last read or wrote it. */
  SessionConflict = 'sessionConflict',
  /**
   * The database cannot be opened or was closed: site storage is blocked or missing, it was
   * upgraded by a newer version of the app, or another tab deleted it.
   */
  Unavailable = 'unavailable',
  /** Anything else, such as a browser or database failure; the original error is its cause. */
  Unknown = 'unknown',
}

interface IErrorLike {
  name?: unknown;
  inner?: unknown;
  failures?: unknown;
}

/** An error the storage layer reports on purpose; its code tells the caller what went wrong. */
export class RepositoryError extends Error {
  override name = 'RepositoryError';
  readonly code: ERepositoryErrorCode;

  constructor(code: ERepositoryErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.code = code;
  }
}

/**
 * Lists the names of an error and the errors it wraps: Dexie keeps the IndexedDB error in
 * `inner`, and a bulk write keeps one error per failed row in `failures`.
 */
const listErrorNames = (error: unknown): string[] => {
  if (typeof error !== 'object' || error === null) return [];

  const { name, inner, failures } = error as IErrorLike;
  const names = typeof name === 'string' ? [name] : [];
  const nested = Array.isArray(failures) ? failures : [inner];

  return [...names, ...nested.flatMap((item) => listErrorNames(item))];
};

// Dexie's names for a database that cannot be opened or is no longer open.
const UNAVAILABLE_ERROR_NAMES = new Set([
  'MissingAPIError',
  'OpenFailedError',
  'VersionError',
  'DatabaseClosedError',
]);

/**
 * Turns any error from the database into a RepositoryError: a full disk, a duplicate name and a
 * database that cannot be used get their own codes; anything else is Unknown, with the original
 * error as its cause.
 */
export const toRepositoryError = (error: unknown): RepositoryError => {
  if (error instanceof RepositoryError) return error;

  const names = listErrorNames(error);

  if (names.includes('QuotaExceededError')) {
    return new RepositoryError(ERepositoryErrorCode.StorageFull, 'Storage is full.', {
      cause: error,
    });
  }

  // The only unique index besides the primary keys is the chapter name key, and new ids are
  // random UUIDs, so a constraint error means a duplicate name.
  if (names.includes('ConstraintError')) {
    return new RepositoryError(
      ERepositoryErrorCode.DuplicateName,
      'A chapter with this name already exists.',
      { cause: error },
    );
  }

  if (names.some((name) => UNAVAILABLE_ERROR_NAMES.has(name))) {
    return new RepositoryError(ERepositoryErrorCode.Unavailable, 'Site storage is not available.', {
      cause: error,
    });
  }

  return new RepositoryError(ERepositoryErrorCode.Unknown, 'The data could not be read or saved.', {
    cause: error,
  });
};
