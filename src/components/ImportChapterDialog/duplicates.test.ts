import { describe, expect, it } from 'vitest';

import { ETargetSide } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';

import { findDuplicateChapters, formatOverlap } from './duplicates';

/** Builds a chapter row that holds these line keys. */
const createChapter = (name: string, lineKeys: string[]): IChapterRecord => {
  return {
    id: name,
    name,
    nameKey: name.toLowerCase(),
    side: ETargetSide.Both,
    pgn: '',
    drillCount: lineKeys.length,
    lineKeys,
    preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
    createdAt: 0,
    updatedAt: 0,
  };
};

describe('duplicates', () => {
  describe('findDuplicateChapters', () => {
    it('lists chapters that hold 75% or more of the new lines, the closest first', () => {
      const close = createChapter('Close', ['a', 'b', 'c']);
      const exact = createChapter('Exact', ['a', 'b', 'c', 'd', 'x']);
      const far = createChapter('Far', ['a', 'b']);

      const duplicates = findDuplicateChapters(['a', 'b', 'c', 'd'], [close, exact, far]);

      expect(duplicates).toEqual([
        { chapter: exact, overlap: 1 },
        { chapter: close, overlap: 0.75 },
      ]);
    });

    it('counts a line key written twice once', () => {
      const chapter = createChapter('Najdorf', ['a', 'b', 'c']);

      expect(findDuplicateChapters(['a', 'a', 'b', 'c', 'd'], [chapter])).toEqual([
        { chapter, overlap: 0.75 },
      ]);
    });

    it('finds nothing without new lines', () => {
      expect(findDuplicateChapters([], [createChapter('Najdorf', ['a'])])).toEqual([]);
    });
  });

  describe('formatOverlap', () => {
    it('rounds down to a whole percent', () => {
      expect(formatOverlap(0.799)).toBe('79%');
      expect(formatOverlap(1)).toBe('100%');
    });
  });
});
