import { useLiveQuery } from 'dexie-react-hooks';

import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { chapterRepository } from '@/data/repositories';

/** One chapter, kept up to date. */
export interface IUseChapterResult {
  /** The chapter. Null while loading, and when there is none with the id or it can't be read. */
  chapter: IChapterRecord | null;
  /** True until the chapter has been read for the first time. */
  isLoading: boolean;
}

/** Reads one chapter by id and follows its changes, also those made in another tab. */
export function useChapter(id: string): IUseChapterResult {
  // Wrapped in an object, so "no such chapter" can be told apart from "not read yet".
  const read = useLiveQuery(
    async () => ({ chapter: (await chapterRepository.get(id)) ?? null }),
    [id],
  );

  return { chapter: read?.chapter ?? null, isLoading: !read };
}
