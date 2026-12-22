import { describe, expect, it } from 'vitest';

import { EPgnErrorCode } from '../types';
import { checkSyntax } from './validate';

describe('checkSyntax', () => {
  it('passes one valid game', () => {
    expect(checkSyntax('[Event "x"]\n\n1. e4 e5 (1... c5) 2. Nf3 *')).toBeNull();
  });

  it('names the line and column of an unexpected character', () => {
    expect(checkSyntax('[Event "x"]\n\n1. e4 e5 2. Nf3 )')).toEqual({
      code: EPgnErrorCode.Syntax,
      message: "Line 3, column 17: unexpected ')'.",
      line: 3,
      column: 17,
    });
  });

  it('reports a file that ends too soon', () => {
    expect(checkSyntax('1. e4 (1. d4')?.message).toBe('Line 1, column 13: unexpected end of file.');
  });

  it('never shows the parser raw message', () => {
    expect(checkSyntax('1. e4 e5 2. Kxx9 *')?.message).toBe("Line 1, column 15: unexpected 'x'.");
  });

  it('counts the games in a multi-game file', () => {
    const text = '[Event "a"]\n\n1. e4 *\n\n[Event "b"]\n\n1. d4 *\n';

    expect(checkSyntax(text)).toEqual({
      code: EPgnErrorCode.MultipleGames,
      message: 'This file has 2 games. Import one game per file.',
      gameCount: 2,
    });
  });
});
