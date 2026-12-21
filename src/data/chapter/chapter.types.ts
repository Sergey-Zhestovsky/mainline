import type { IBoardPreview } from '@/core/pgn/types';
import type { ETargetSide } from '@/core/training/types';

/** The id and times a chapters row is built with. */
export interface IChapterRecordMeta {
  /** A UUID, stable across backups. */
  id: string;
  /** Epoch ms when the chapter was imported. Never changes. */
  createdAt: number;
  /** Epoch ms of the last change. */
  updatedAt: number;
}

/** One row of the chapters table. */
export interface IChapterRecord extends IChapterRecordMeta {
  /** NFC-normalized and trimmed. 1 to 80 graphemes, with no control characters or line breaks. */
  name: string;
  /** The name without case or extra spaces, used to compare names. Unique. */
  nameKey: string;
  /** Which side the drills are for, or both. */
  side: ETargetSide;
  /** The source of truth: one game, annotations kept. */
  pgn: string;
  /** The number of drills in the pgn. */
  drillCount: number;
  /** The line key of each drill in the pgn. */
  lineKeys: string[];
  /** Where the pgn's main line ends, for a picture of the chapter. */
  preview: IBoardPreview;
}

/** The fields a new chapter is made from. The repository adds the rest. */
export type TChapterWrite = Omit<IChapterRecord, 'nameKey' | keyof IChapterRecordMeta>;

/**
 * A change to a chapter. A new PGN comes grouped with its derived fields, so it can never be
 * written without them.
 */
export type TChapterPatch = Partial<Pick<IChapterRecord, 'name' | 'side'>> & {
  content?: Pick<IChapterRecord, 'pgn' | 'drillCount' | 'lineKeys' | 'preview'>;
};

/** The readable chapters, and how many rows could not be read. */
export interface IChapterList {
  chapters: IChapterRecord[];
  /** Rows left out because they failed validation. */
  unreadableCount: number;
}

/** A chapter rebuilt from elsewhere, such as a backup. It keeps its own id and times. */
export type TChapterRestore = Omit<IChapterRecord, 'nameKey'>;
