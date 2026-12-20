import type { ETargetSide } from '@/core/training/types';
import { toChapterNameKey } from '@/data/chapter/chapter-name';
import type { IChapterRecord } from '@/data/chapter/chapter.types';

/** How Home sorts the chapters. */
export enum EChapterSort {
  NameAsc = 'name-asc',
  NameDesc = 'name-desc',
  Newest = 'newest',
  Oldest = 'oldest',
}

/** Home's side filter: every chapter, or the chapters of one target side. */
export type TSideFilter = 'all' | ETargetSide;

/** What Home shows of the chapter list: the search, side filter and sort, kept in the URL. */
export interface IChapterListQuery {
  /** Text the chapter name must contain, compared as names are: case and extra spaces ignored. */
  q: string;
  side: TSideFilter;
  sort: EChapterSort;
}

const addedDateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** Formats when a chapter was added, such as "2 Dec 2026". */
export const formatAddedDate = (epochMs: number) => addedDateFormat.format(epochMs);

/** Compares names the way a reader expects: case ignored, digits by value. */
const compareNames = (a: IChapterRecord, b: IChapterRecord) => {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });
};

const comparers: Record<EChapterSort, (a: IChapterRecord, b: IChapterRecord) => number> = {
  [EChapterSort.NameAsc]: compareNames,
  [EChapterSort.NameDesc]: (a, b) => compareNames(b, a),
  [EChapterSort.Newest]: (a, b) => b.createdAt - a.createdAt,
  [EChapterSort.Oldest]: (a, b) => a.createdAt - b.createdAt,
};

/**
 * Picks the chapters that match the search and side filter, in the chosen order. The search is
 * matched against each chapter's stored name key, so it ignores case and extra spaces the way the
 * name check does.
 */
export const listChapters = (chapters: IChapterRecord[], query: IChapterListQuery) => {
  const needle = toChapterNameKey(query.q);

  return chapters
    .filter((chapter) => query.side === 'all' || chapter.side === query.side)
    .filter((chapter) => chapter.nameKey.includes(needle))
    .toSorted(comparers[query.sort]);
};
