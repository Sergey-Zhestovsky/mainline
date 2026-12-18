import type { ETargetSide } from '@/core/training/types';

/** The id and times a chapters row is built with. */
export interface IChapterRecordMeta {
  /** A UUID, stable across backups. */
  id: string;
  /** Epoch ms when the chapter was imported; never changes. */
  createdAt: number;
  /** Epoch ms of the last change. */
  updatedAt: number;
}

/** One row of the chapters table. */
export interface IChapterRecord extends IChapterRecordMeta {
  /** NFC-normalized and trimmed; 1 to 80 graphemes, no control characters or line breaks. */
  name: string;
  /** The name compared without case or extra spaces; unique. */
  nameKey: string;
  /** Which side the drills are for, or both. */
  side: ETargetSide;
  /** The source of truth: one game, annotations kept. */
  pgn: string;
  /** Derived from pgn: how many drills it holds. */
  drillCount: number;
  /** Derived from pgn: the line key of every drill, one each. */
  lineKeys: string[];
}

/** What a new chapter is made from: a row without what the repository adds to it. */
export type TChapterWrite = Omit<IChapterRecord, 'nameKey' | keyof IChapterRecordMeta>;

/**
 * A change to a chapter. A new PGN comes grouped with its derived fields, so it can never be
 * written without them.
 */
export type TChapterPatch = Partial<Pick<IChapterRecord, 'name' | 'side'>> & {
  content?: Pick<IChapterRecord, 'pgn' | 'drillCount' | 'lineKeys'>;
};

/** The readable chapters, and how many rows could not be read. */
export interface IChapterList {
  chapters: IChapterRecord[];
  /** Rows left out because they failed validation. */
  unreadableCount: number;
}

/** A chapter rebuilt from elsewhere, such as a backup: it keeps its own id and times. */
export type TChapterRestore = Omit<IChapterRecord, 'nameKey'>;
