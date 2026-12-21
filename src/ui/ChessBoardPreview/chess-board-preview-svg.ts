import bB from '@/ui/chess-pieces/bB.svg?raw';
import bK from '@/ui/chess-pieces/bK.svg?raw';
import bN from '@/ui/chess-pieces/bN.svg?raw';
import bP from '@/ui/chess-pieces/bP.svg?raw';
import bQ from '@/ui/chess-pieces/bQ.svg?raw';
import bR from '@/ui/chess-pieces/bR.svg?raw';
import wB from '@/ui/chess-pieces/wB.svg?raw';
import wK from '@/ui/chess-pieces/wK.svg?raw';
import wN from '@/ui/chess-pieces/wN.svg?raw';
import wP from '@/ui/chess-pieces/wP.svg?raw';
import wQ from '@/ui/chess-pieces/wQ.svg?raw';
import wR from '@/ui/chess-pieces/wR.svg?raw';

/** The side shown at the bottom of a board. */
export type TBoardOrientation = 'white' | 'black';

export interface IChessBoardPreviewSvgOptions {
  /** Where the pieces stand: the first field of a FEN. */
  fen: string;
  /** The side shown at the bottom. */
  orientation: TBoardOrientation;
  /** The squares to highlight, such as the last move's from and to. */
  highlight: readonly string[];
  /** The highlight's CSS color. */
  highlightColor: string;
}

/** The piece files by piece code: "w" or "b", then the piece's FEN letter in upper case. */
const PIECE_FILES: Record<string, string> = { bB, bK, bN, bP, bQ, bR, wB, wK, wN, wP, wQ, wR };

const FILES = 'abcdefgh';

/** Turns a piece file into a symbol sized to one square, so `<use>` can place it. */
const toSymbol = (code: string) => {
  const piece = PIECE_FILES[code]!.replace(
    /\swidth="[^"]*"\s+height="[^"]*"/,
    ' width="1" height="1"',
  );
  return `<symbol id="${code}" viewBox="0 0 1 1">${piece}</symbol>`;
};

/** Finds where a square sits in the picture, in squares from the top left corner. */
const placeSquare = (file: number, rank: number, orientation: TBoardOrientation) => {
  return orientation === 'white' ? { x: file, y: 8 - rank } : { x: 7 - file, y: rank - 1 };
};

/**
 * Draws the pieces and highlighted squares of a position as an SVG eight units wide. The squares
 * themselves are left out: the board under the picture draws them.
 */
export const buildChessBoardPreviewSvg = ({
  fen,
  orientation,
  highlight,
  highlightColor,
}: IChessBoardPreviewSvgOptions) => {
  const used = new Set<string>();
  const uses: string[] = [];

  fen.split('/').forEach((row, rowIndex) => {
    const rank = 8 - rowIndex;
    let file = 0;

    for (const char of row) {
      if (/\d/.test(char)) {
        file += Number(char);
        continue;
      }

      const code = (char === char.toUpperCase() ? 'w' : 'b') + char.toUpperCase();

      if (PIECE_FILES[code]) {
        const { x, y } = placeSquare(file, rank, orientation);
        used.add(code);
        uses.push(`<use href="#${code}" x="${x}" y="${y}" width="1" height="1"/>`);
      }

      file += 1;
    }
  });

  const squares = highlight.map((square) => {
    const { x, y } = placeSquare(FILES.indexOf(square[0]!), Number(square[1]), orientation);
    return `<rect x="${x}" y="${y}" width="1" height="1" fill="${highlightColor}"/>`;
  });

  const symbols = [...used].map(toSymbol);

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8">' +
    `<defs>${symbols.join('')}</defs>${squares.join('')}${uses.join('')}</svg>`
  );
};
