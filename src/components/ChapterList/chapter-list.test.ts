import { describe, expect, it } from 'vitest';

import { ETargetSide } from '@/core/training/types';
import { toChapterNameKey } from '@/data/chapter/chapter-name';
import type { IChapterRecord } from '@/data/chapter/chapter.types';

import { EChapterSort, formatAddedDate, listChapters } from './chapter-list';

/** Builds a chapter row with only the fields the list reads set. */
const createChapter = (name: string, side: ETargetSide, createdAt: number): IChapterRecord => {
  return {
    id: name,
    name,
    nameKey: toChapterNameKey(name),
    side,
    pgn: '',
    drillCount: 1,
    lineKeys: [],
    preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
    createdAt,
    updatedAt: createdAt,
  };
};

const chapters = [
  createChapter('Sicilian  Najdorf', ETargetSide.Black, 3),
  createChapter('italian Game', ETargetSide.White, 1),
  createChapter('Caro-Kann Advance', ETargetSide.Both, 2),
];

/** Lists the names of the chapters the query picks. */
const listNames = (query: Partial<Parameters<typeof listChapters>[1]>) => {
  const fullQuery = { q: '', side: 'all' as const, sort: EChapterSort.Newest, ...query };
  return listChapters(chapters, fullQuery).map((chapter) => chapter.name);
};

describe('chapter-list', () => {
  describe('listChapters', () => {
    it('lists every chapter, newest first, by default', () => {
      expect(listNames({})).toEqual(['Sicilian  Najdorf', 'Caro-Kann Advance', 'italian Game']);
    });

    it('sorts by name either way, ignoring case, and by date oldest first', () => {
      expect(listNames({ sort: EChapterSort.NameAsc })).toEqual([
        'Caro-Kann Advance',
        'italian Game',
        'Sicilian  Najdorf',
      ]);
      expect(listNames({ sort: EChapterSort.NameDesc })[0]).toBe('Sicilian  Najdorf');
      expect(listNames({ sort: EChapterSort.Oldest })[0]).toBe('italian Game');
    });

    it('keeps the chapters whose name holds the search, ignoring case and extra spaces', () => {
      expect(listNames({ q: '  ITALIAN ' })).toEqual(['italian Game']);
      expect(listNames({ q: 'sicilian najdorf' })).toEqual(['Sicilian  Najdorf']);
      expect(listNames({ q: 'italian   game' })).toEqual(['italian Game']);
      expect(listNames({ q: 'an' })).toEqual([
        'Sicilian  Najdorf',
        'Caro-Kann Advance',
        'italian Game',
      ]);
    });

    it('keeps only the chapters of the side picked', () => {
      expect(listNames({ side: ETargetSide.Both })).toEqual(['Caro-Kann Advance']);
    });

    it('leaves the list it was given unchanged', () => {
      const before = chapters.map((chapter) => chapter.name);
      listNames({ sort: EChapterSort.NameAsc });
      expect(chapters.map((chapter) => chapter.name)).toEqual(before);
    });
  });

  describe('formatAddedDate', () => {
    it('writes the day, short month and year', () => {
      expect(formatAddedDate(new Date(2026, 11, 2).getTime())).toBe('2 Dec 2026');
    });
  });
});
