import { describe, expect, it } from 'vitest';

import {
  describeStorageError,
  ERepositoryErrorCode,
  RepositoryError,
  toRepositoryError,
} from './errors';

const namedError = (name: string, extra: object = {}) => {
  return Object.assign(new Error(name), { name }, extra);
};

describe('errors', () => {
  describe('toRepositoryError', () => {
    it('keeps a RepositoryError as it is', () => {
      const error = new RepositoryError(ERepositoryErrorCode.NotFound, 'Missing.');
      expect(toRepositoryError(error)).toBe(error);
    });

    it('reports a full disk, also when Dexie wraps it', () => {
      const wrapped = namedError('AbortError', { inner: namedError('QuotaExceededError') });

      expect(toRepositoryError(wrapped)).toMatchObject({
        code: ERepositoryErrorCode.StorageFull,
        cause: wrapped,
      });
    });

    it('reports a constraint error in a bulk write as a duplicate name', () => {
      const bulk = namedError('BulkError', { failures: [namedError('ConstraintError')] });
      expect(toRepositoryError(bulk).code).toBe(ERepositoryErrorCode.DuplicateName);
    });

    it('reports a database that cannot be opened or was closed as Unavailable', () => {
      for (const name of [
        'MissingAPIError',
        'OpenFailedError',
        'VersionError',
        'DatabaseClosedError',
      ]) {
        expect(toRepositoryError(namedError(name)).code).toBe(ERepositoryErrorCode.Unavailable);
      }
    });

    it('reports anything else as Unknown, keeping the original as the cause', () => {
      const original = new TypeError('Broken.');

      for (const error of [original, 'text', null]) {
        const result = toRepositoryError(error);
        expect(result).toBeInstanceOf(RepositoryError);
        expect(result).toMatchObject({ code: ERepositoryErrorCode.Unknown, cause: error });
      }
    });
  });

  describe('describeStorageError', () => {
    it('says when site storage is full', () => {
      const error = new RepositoryError(ERepositoryErrorCode.StorageFull, 'Storage is full.');
      expect(describeStorageError(error)).toBe('Site storage is full.');
    });

    it('asks to try again for any other failure', () => {
      expect(describeStorageError(new Error('Boom.'))).toBe('Something went wrong. Try again.');
    });
  });
});
