import { describe, expect, it } from 'vitest';

import { EShapeColor } from '../types';
import { cleanNags, readComment } from './annotations';

describe('annotations', () => {
  describe('cleanNags', () => {
    it('keeps the first move-quality NAG', () => {
      expect(cleanNags([1, 2])).toEqual([1]);
      expect(cleanNags([6, 5, 3])).toEqual([6]);
    });

    it('keeps the first position NAG', () => {
      expect(cleanNags([14, 16, 10])).toEqual([14]);
    });

    it('keeps every other NAG, in the order written', () => {
      expect(cleanNags([32, 2, 1, 14, 16, 36, 140])).toEqual([32, 2, 14, 36, 140]);
    });

    it('returns an empty list for no NAGs', () => {
      expect(cleanNags(undefined)).toEqual([]);
      expect(cleanNags([])).toEqual([]);
    });
  });

  describe('readComment', () => {
    it('returns null and no shapes when there is no comment', () => {
      expect(readComment(undefined)).toEqual({ comment: null, shapes: [] });
      expect(readComment(['  '])).toEqual({ comment: null, shapes: [] });
    });

    it('joins several comments with a space and collapses whitespace', () => {
      expect(readComment(['Main\nidea', '  then   castle ']).comment).toBe('Main idea then castle');
    });

    it('turns [%cal] into arrows and [%csl] into square highlights', () => {
      const { comment, shapes } = readComment(['Watch d4 [%cal Ge2e4,Bd2d4] [%csl Re5,Ye4]']);

      expect(comment).toBe('Watch d4');
      expect(shapes).toEqual([
        { from: 'e2', to: 'e4', color: EShapeColor.Green },
        { from: 'd2', to: 'd4', color: EShapeColor.Blue },
        { from: 'e5', to: null, color: EShapeColor.Red },
        { from: 'e4', to: null, color: EShapeColor.Yellow },
      ]);
    });

    it('removes [%clk], [%eval] and unknown commands from the text', () => {
      const { comment, shapes } = readComment([
        '[%clk 0:05:00] Fine [%eval -0.25] [%foo a b] move',
      ]);

      expect(comment).toBe('Fine move');
      expect(shapes).toEqual([]);
    });

    it('returns null when only commands were written', () => {
      expect(readComment(['[%cal Ge2e4]']).comment).toBeNull();
    });

    it('keeps shapes in the order written, across commands and comments', () => {
      const { shapes } = readComment(['[%csl Ra1] [%cal Gb1c3]', '[%csl Bh8]']);

      expect(shapes.map((shape) => shape.from)).toEqual(['a1', 'b1', 'h8']);
    });

    it.each([
      ['a lowercase color', '[%cal ge2e4]'],
      ['a space after a comma', '[%cal Ge2e4, Rd2d4]'],
      ['a square off the board', '[%csl Yi9]'],
      ['an unknown color', '[%cal Xe2e4]'],
    ])('drops a malformed shape command with %s', (_, command) => {
      expect(readComment([`Plan ${command} here`])).toEqual({ comment: 'Plan here', shapes: [] });
    });
  });
});
