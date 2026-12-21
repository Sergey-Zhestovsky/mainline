import type { IChapterRecord } from '@/data/chapter/chapter.types';

/** The props of Home's two chapter views, the table and the cards. */
export interface IChapterListProps {
  /** The chapters to list, already filtered and sorted. */
  chapters: IChapterRecord[];
  /** The ids of the checked chapters. */
  selectedIds: ReadonlySet<string>;
  /** Called when a chapter's checkbox changes. */
  onSelectChange: (chapter: IChapterRecord, isSelected: boolean) => void;
  /** Called by Export PGN in a chapter's menu. */
  onExport: (chapter: IChapterRecord) => void;
  /** Called by Delete in a chapter's menu. The page asks to confirm. */
  onDelete: (chapter: IChapterRecord) => void;
}
