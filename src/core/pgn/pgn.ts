import { emptyHeaders, parsePgn as buildGames } from 'chessops/pgn';

import { extractDrills } from './internal/extract';
import { normalizePgn } from './internal/utils';
import { checkSyntax } from './internal/validate';
import { EPgnErrorCode, type TPgnResult } from './types';

/** Builds the error result for a PGN without moves. */
const buildNoMovesResponse = (): TPgnResult => {
  return {
    ok: false,
    error: { code: EPgnErrorCode.NoMoves, message: 'This PGN has no moves.' },
  };
};

/** Parses PGN text into a list of drills. The first error found stops it. */
export const parsePgn = (text: string): TPgnResult => {
  const pgn = normalizePgn(text);
  if (!pgn) return buildNoMovesResponse();

  // Syntax errors name a line and column, so the check reads the text as the user wrote it.
  const syntaxError = checkSyntax(text);
  if (syntaxError) return { ok: false, error: syntaxError };

  // pgn-parser reports where an error is. Chessops builds the tree, because it keeps comments raw.
  const games = buildGames(pgn, emptyHeaders);
  if (games.length > 1) throw new Error(`PGN parsers disagree: ${games.length} games.`);

  const game = games[0];
  if (!game?.moves.children.length) return buildNoMovesResponse();

  return extractDrills(game);
};
