import * as v from 'valibot';

import { ERepositoryErrorCode, RepositoryError } from './errors';

/**
 * Reads a stored row; undefined if it does not match the schema. A row in storage can be corrupt
 * through no fault of the app, so this never throws: the caller skips or discards the row.
 */
export const readRow = <T>(schema: v.GenericSchema<unknown, T>, row: unknown): T | undefined => {
  const result = v.safeParse(schema, row);
  return result.success ? result.output : undefined;
};

/**
 * Checks a row against the schema its reads use, so nothing is written that would later be read
 * back as unreadable. Returns the schema's output: unknown fields are dropped. Throws
 * RepositoryError with `code`, by default InvalidData: a bug in the caller, not in stored data.
 */
export const validateRow = <T>(
  schema: v.GenericSchema<unknown, T>,
  row: unknown,
  code = ERepositoryErrorCode.InvalidData,
): T => {
  const result = v.safeParse(schema, row);

  if (!result.success) {
    throw new RepositoryError(code, `Refused to write invalid data: ${v.summarize(result.issues)}`);
  }

  return result.output;
};
