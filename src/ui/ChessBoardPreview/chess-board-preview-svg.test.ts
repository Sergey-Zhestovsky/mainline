import { describe, expect, it } from 'vitest';

import { buildChessBoardPreviewSvg } from './chess-board-preview-svg';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';

/** Reads where each piece is placed, as "code@x,y". */
const readPlacements = (svg: string) => {
  return [...svg.matchAll(/<use href="#(\w+)" x="(\d)" y="(\d)"/g)].map(
    ([, code, x, y]) => `${code}@${x},${y}`,
  );
};

describe('buildChessBoardPreviewSvg', () => {
  it('places every piece, with each kind defined once', () => {
    const svg = buildChessBoardPreviewSvg({
      fen: START,
      orientation: 'white',
      highlight: [],
      highlightColor: 'red',
    });

    expect(readPlacements(svg)).toHaveLength(32);
    expect(svg.match(/<symbol /g)).toHaveLength(12);
    expect(readPlacements(svg)).toContain('wK@4,7');
    expect(readPlacements(svg)).toContain('bQ@3,0');
  });

  it('turns the board for black, with a1 at the top right', () => {
    const svg = buildChessBoardPreviewSvg({
      fen: '8/8/8/8/8/8/8/R7',
      orientation: 'black',
      highlight: [],
      highlightColor: 'red',
    });

    expect(readPlacements(svg)).toEqual(['wR@7,0']);
  });

  it('highlights the squares it is given, under the pieces', () => {
    const svg = buildChessBoardPreviewSvg({
      fen: '8/8/8/8/8/5N2/8/8',
      orientation: 'white',
      highlight: ['g1', 'f3'],
      highlightColor: 'gold',
    });

    expect(svg).toContain('<rect x="6" y="7" width="1" height="1" fill="gold"/>');
    expect(svg).toContain('<rect x="5" y="5" width="1" height="1" fill="gold"/>');
    expect(svg.indexOf('<rect')).toBeLessThan(svg.indexOf('<use'));
  });

  it('sizes each piece file to one square', () => {
    const svg = buildChessBoardPreviewSvg({
      fen: '8/8/8/8/8/8/8/K7',
      orientation: 'white',
      highlight: [],
      highlightColor: 'red',
    });

    expect(svg).not.toContain('50mm');
    expect(svg).toMatch(/<symbol id="wK" viewBox="0 0 1 1"><svg [^>]*width="1" height="1"/);
  });
});
