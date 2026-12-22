import { parseGames } from '@mliebelt/pgn-parser';

import { EPgnErrorCode, type IPgnError } from '../types';

interface IParserSyntaxError {
  location: { start: { line: number; column: number } };
  found: string | null;
}

const isParserSyntaxError = (error: unknown): error is IParserSyntaxError => {
  if (typeof error !== 'object' || error === null) return false;

  const location = (error as { location?: { start?: { line?: unknown } } }).location;
  return typeof location?.start?.line === 'number';
};

const describeFound = (found: string | null) => {
  if (found === null) return 'end of file';
  if (found === '\n' || found === '\r') return 'line break';
  return `'${found}'`;
};

/**
 * Checks the PGN's syntax and that it holds one game. Move legality is checked later, when the
 * lines are replayed. The parser's own messages list every token it expected, so they are never
 * shown. The message is built from the error's position instead.
 */
export const checkSyntax = (text: string): IPgnError | null => {
  try {
    const gameCount = parseGames(text).length;

    if (gameCount > 1) {
      return {
        code: EPgnErrorCode.MultipleGames,
        message: `This file has ${gameCount} games. Import one game per file.`,
        gameCount,
      };
    }

    return null;
  } catch (error) {
    if (!isParserSyntaxError(error)) throw error;

    const { line, column } = error.location.start;
    return {
      code: EPgnErrorCode.Syntax,
      message: `Line ${line}, column ${column}: unexpected ${describeFound(error.found)}.`,
      line,
      column,
    };
  }
};
