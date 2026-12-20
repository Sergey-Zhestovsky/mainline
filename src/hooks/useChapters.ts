import { useLiveQuery } from 'dexie-react-hooks';

import { pgnParser } from '@/core/pgn/pgn-parser';
import type { IPgnError } from '@/core/pgn/types';
import type { ETargetSide } from '@/core/training/types';
import type { IChapterRecord, TChapterPatch } from '@/data/chapter/chapter.types';
import { chapterRepository } from '@/data/repositories';

/** A chapter as the user enters it. */
export interface IChapterInput {
  name: string;
  side: ETargetSide;
  pgn: string;
}

/** What saving a chapter gives: the saved chapter, or why its PGN was refused. */
export type TChapterSaveResult =
  { ok: true; chapter: IChapterRecord } | { ok: false; pgnError: IPgnError };

/** What useChapters gives: the chapter list, kept up to date, and the actions that change it. */
export interface IUseChaptersResult {
  /**
   * Every readable chapter, in no particular order: sorting and filtering are the page's to do.
   * Empty while loading.
   */
  chapters: IChapterRecord[];
  /** Stored chapters that could not be read and are left out of `chapters`. */
  unreadableCount: number;
  /** True until the list has been read for the first time. */
  isLoading: boolean;
  /** Parses the PGN and saves a new chapter with the drill count and line keys it gives. */
  importChapter: (input: IChapterInput) => Promise<TChapterSaveResult>;
  /** Updates a chapter's name, side or PGN. */
  updateChapter: (id: string, changes: Partial<IChapterInput>) => Promise<TChapterSaveResult>;
  /** Deletes a chapter for good. */
  removeChapter: (id: string) => Promise<void>;
  /** Finds the readable chapters that hold at least one of these line keys, each once. */
  findChaptersWithLines: (lineKeys: readonly string[]) => Promise<IChapterRecord[]>;
}

/** A chapter's PGN together with the fields derived from it, which are always stored together. */
type TChapterContent = NonNullable<TChapterPatch['content']>;

type TChapterContentResult =
  { ok: true; content: TChapterContent } | { ok: false; error: IPgnError };

/** Parses a PGN into what a chapter stores with it: the drill count and each drill's line key. */
const readChapterContent = async (pgn: string): Promise<TChapterContentResult> => {
  const parsed = await pgnParser.processPgn(pgn);
  if (!parsed.ok) return parsed;

  const lineKeys = [...new Set(parsed.drills.map((drill) => drill.key))];
  return { ok: true, content: { pgn, drillCount: parsed.drills.length, lineKeys } };
};

/**
 * Reads the chapter list and gives the actions that import, update and remove chapters.
 *
 * A bad PGN comes back in the result. Storage failures, such as a duplicate name or a full disk,
 * throw a RepositoryError.
 */
export function useChapters(): IUseChaptersResult {
  const list = useLiveQuery(() => chapterRepository.list(), []);
  const chapters = list?.chapters ?? [];

  const importChapter = async (input: IChapterInput): Promise<TChapterSaveResult> => {
    const result = await readChapterContent(input.pgn);
    if (!result.ok) return { ok: false, pgnError: result.error };

    const chapter = await chapterRepository.create({
      name: input.name,
      side: input.side,
      ...result.content,
    });

    return { ok: true, chapter };
  };

  const updateChapter = async (
    id: string,
    changes: Partial<IChapterInput>,
  ): Promise<TChapterSaveResult> => {
    const patch: TChapterPatch = { name: changes.name, side: changes.side };

    if (changes.pgn !== undefined) {
      const result = await readChapterContent(changes.pgn);
      if (!result.ok) return { ok: false, pgnError: result.error };
      patch.content = result.content;
    }

    const chapter = await chapterRepository.update(id, patch);
    return { ok: true, chapter };
  };

  const removeChapter = (id: string) => {
    return chapterRepository.remove(id);
  };

  const findChaptersWithLines = (lineKeys: readonly string[]) => {
    return chapterRepository.findByLineKeys(lineKeys);
  };

  return {
    chapters,
    unreadableCount: list?.unreadableCount ?? 0,
    isLoading: !list,
    importChapter,
    updateChapter,
    removeChapter,
    findChaptersWithLines,
  };
}
