import { Chess, type Position } from 'chessops/chess';
import { parseFen } from 'chessops/fen';

/**
 * Prepares PGN text for chessops: unifies line endings, removes blank lines and trims it.
 * Chessops ends a game at a blank line.
 */
export const normalizePgn = (text: string) => {
  return text
    .replace(/\r\n?/g, '\n') // Windows "\r\n" and old Mac "\r" line endings become "\n"
    .replace(/\n(?:[ \t]*\n)+/g, '\n') // lines empty or holding only spaces and tabs are removed
    .trim();
};

/**
 * Sets up the start position from the [FEN] header. Uses the standard position when there is no
 * header or [SetUp "0"] turns it off. Returns null when the FEN is not a valid position.
 */
export const createStartPosition = (headers: Map<string, string>): Position | null => {
  const fen = headers.get('FEN')?.trim();
  if (!fen || headers.get('SetUp')?.trim() === '0') return Chess.default();

  const setup = parseFen(fen);
  if (setup.isErr) return null;

  const position = Chess.fromSetup(setup.value);
  return position.isOk ? position.value : null;
};
