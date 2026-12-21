import { describe, expect, it } from 'vitest';

import { ETargetSide } from './types';
import { pickItem, readBoardOrientation } from './utils';

describe('utils', () => {
  describe('pickItem', () => {
    it('maps the number onto the items, keeping 0 and numbers near 1 in range', () => {
      expect(pickItem(['a', 'b', 'c'], 0)).toBe('a');
      expect(pickItem(['a', 'b', 'c'], 0.5)).toBe('b');
      expect(pickItem(['a', 'b', 'c'], 0.9999)).toBe('c');
    });
  });

  describe('readBoardOrientation', () => {
    it('puts Black at the bottom only when Black is trained', () => {
      expect(readBoardOrientation(ETargetSide.Black)).toBe('black');
      expect(readBoardOrientation(ETargetSide.White)).toBe('white');
      expect(readBoardOrientation(ETargetSide.Both)).toBe('white');
    });
  });
});
