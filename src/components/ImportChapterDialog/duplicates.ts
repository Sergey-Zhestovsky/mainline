import type { IChapterRecord } from '@/data/chapter/chapter.types';

/** The share of a new PGN's lines a saved chapter must hold to be listed as a possible duplicate. */
const DUPLICATE_OVERLAP = 0.75;

/** A saved chapter that already holds most of a new PGN's lines. */
export interface IDuplicateChapter {
  chapter: IChapterRecord;
  /** The share of the new PGN's lines the chapter holds, from 0.75 to 1. */
  overlap: number;
}

/**
 * Finds the saved chapters that already hold most of a new PGN's lines, the closest match first.
 * Pass the new PGN's line keys and the chapters that share at least one of them.
 */
export const findDuplicateChapters = (
  lineKeys: readonly string[],
  chapters: readonly IChapterRecord[],
): IDuplicateChapter[] => {
  const keys = new Set(lineKeys);
  if (keys.size === 0) return [];

  return chapters
    .map((chapter) => {
      const saved = new Set(chapter.lineKeys);
      const shared = [...keys].filter((key) => saved.has(key)).length;
      return { chapter, overlap: shared / keys.size };
    })
    .filter((match) => match.overlap >= DUPLICATE_OVERLAP)
    .toSorted((a, b) => b.overlap - a.overlap);
};

/**
 * Writes an overlap as a whole percent, rounded down, so a listed chapter never shows less than
 * the 75% it needed: 0.799 is "79%".
 */
export const formatOverlap = (overlap: number) => `${Math.floor(overlap * 100)}%`;
