import { emptyHeaders, parsePgn as buildGames } from 'chessops/pgn';

import { extractDrills } from './internal/extract';
import { checkSyntax } from './internal/validate';
import { EPgnErrorCode, type TPgnResult } from './types';

/**
 * Builds the error result for a PGN without moves.
 */
const buildNoMovesResponse = (): TPgnResult => {
  return {
    ok: false,
    error: { code: EPgnErrorCode.NoMoves, message: 'This PGN has no moves.' },
  };
};

/**
 * Prepares PGN text for chessops: unifies line endings, removes blank lines and trims it.
 * Chessops ends a game at a blank line.
 */
const normalizePgn = (text: string) => {
  return text
    .replace(/\r\n?/g, '\n') // Windows "\r\n" and old Mac "\r" line endings become "\n"
    .replace(/\n(?:[ \t]*\n)+/g, '\n') // lines empty or holding only spaces and tabs are removed
    .trim();
};

/**
 * Parses PGN text into a list of drills. The first error found stops it.
 */
export const parsePgn = (text: string): TPgnResult => {
  const pgn = normalizePgn(text);
  if (!pgn) return buildNoMovesResponse();

  // Syntax errors name a line and column, so the check reads the text as the user wrote it.
  const syntaxError = checkSyntax(text);
  if (syntaxError) return { ok: false, error: syntaxError };

  // pgn-parser reports where an error is; chessops builds the tree, as it keeps comments raw.
  const games = buildGames(pgn, emptyHeaders);
  if (games.length > 1) throw new Error(`PGN parsers disagree: ${games.length} games`);

  const game = games[0];
  if (!game?.moves.children.length) return buildNoMovesResponse();

  return extractDrills(game);
};
