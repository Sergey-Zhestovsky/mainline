import * as v from 'valibot';

import { ERepositoryErrorCode, RepositoryError } from './errors';

/**
 * Reads a stored row, or returns undefined if it doesn't match the schema. A stored row can be
 * corrupt through no fault of the app, so this never throws. The caller skips or discards the row.
 */
export const readRow = <T>(schema: v.GenericSchema<unknown, T>, row: unknown): T | undefined => {
  const result = v.safeParse(schema, row);
  return result.success ? result.output : undefined;
};

/**
 * Checks a row against the schema its reads use, so nothing unreadable gets written. Returns the
 * schema's output, without unknown fields. Throws RepositoryError with `code`, InvalidData by
 * default, since a bad row is a bug in the caller.
 */
export const validateRow = <T>(
  schema: v.GenericSchema<unknown, T>,
  row: unknown,
  code = ERepositoryErrorCode.InvalidData,
): T => {
  const result = v.safeParse(schema, row);

  if (!result.success) {
    throw new RepositoryError(
      code,
      `Refused to write invalid data: ${v.summarize(result.issues)}.`,
    );
  }

  return result.output;
};
