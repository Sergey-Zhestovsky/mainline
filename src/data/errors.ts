export enum ERepositoryErrorCode {
  /** Another chapter already has this name, compared without case. */
  DuplicateName = 'duplicateName',
  /** No chapter has this id. */
  NotFound = 'notFound',
  /** A row failed its schema before it was written. This is a bug in the caller, not the data. */
  InvalidData = 'invalidData',
  /** The browser refused the write because the site's storage is full. */
  StorageFull = 'storageFull',
  /** Another tab wrote the saved session since this tab last read or wrote it. */
  SessionConflict = 'sessionConflict',
  /**
   * The database can't be opened or was closed. For example, site storage is blocked, a newer
   * version of the app upgraded it, or another tab deleted it.
   */
  Unavailable = 'unavailable',
  /** Any other failure, such as a browser or database error. The original error is its cause. */
  Unknown = 'unknown',
}

interface IErrorLike {
  name?: unknown;
  inner?: unknown;
  failures?: unknown;
}

/** An error the storage layer throws on purpose. Its code tells the caller what went wrong. */
export class RepositoryError extends Error {
  override name = 'RepositoryError';
  readonly code: ERepositoryErrorCode;

  constructor(code: ERepositoryErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.code = code;
  }
}

/**
 * Lists the names of an error and of the errors it wraps. Dexie keeps the IndexedDB error in
 * `inner`, and a bulk write keeps one error per failed row in `failures`.
 */
const listErrorNames = (error: unknown): string[] => {
  if (typeof error !== 'object' || error === null) return [];

  const { name, inner, failures } = error as IErrorLike;
  const names = typeof name === 'string' ? [name] : [];
  const nested = Array.isArray(failures) ? failures : [inner];

  return [...names, ...nested.flatMap((item) => listErrorNames(item))];
};

/** Dexie's error names for a database that can't be opened or is no longer open. */
const UNAVAILABLE_ERROR_NAMES = new Set([
  'MissingAPIError',
  'OpenFailedError',
  'VersionError',
  'DatabaseClosedError',
]);

/**
 * Converts any database error into a RepositoryError. A full disk, a duplicate name and an unusable
 * database get their own codes. Anything else is Unknown, with the original error as its cause.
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

/** Explains a failed save or delete in one sentence, for an alert or a toast. */
export const describeStorageError = (error: unknown) => {
  if (error instanceof RepositoryError && error.code === ERepositoryErrorCode.StorageFull) {
    return 'Site storage is full.';
  }

  return 'Something went wrong. Try again.';
};
