import { useState } from 'react';

import { readBoardOrientation } from '@/core/training/utils';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { Card } from '@/ui/Card/Card';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { ChessBoardPreview } from '@/ui/ChessBoardPreview/ChessBoardPreview';
import { createMenuHandle } from '@/ui/Menu/Menu.handle';
import { SideChip } from '@/ui/SideChip/SideChip';
import { formatCount } from '@/utils/format-count';

import { formatAddedDate } from './chapter-list';
import { ChapterActions, ChapterMenu } from './ChapterActions';
import { ChapterNameLink } from './ChapterNameLink';
import type { IChapterListProps } from './types';

/**
 * Lists the chapters as a grid of cards. Each card shows a checkbox, the name, a board with the
 * end of the main line, the target side, drill count and date added, with Train, Learn and a menu
 * of more actions. The name opens the Chapter page.
 */
export function ChapterCards({
  chapters,
  selectedIds,
  onSelectChange,
  onExport,
  onDelete,
}: IChapterListProps) {
  // One menu serves every card, so a long list mounts no menu of its own per chapter.
  const [menuHandle] = useState(() => createMenuHandle<IChapterRecord>());

  return (
    <>
      <ul aria-label="Chapters" className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {chapters.map((chapter) => (
          <Card key={chapter.id} render={<li />} flush className="flex flex-col">
            <div className="flex flex-col gap-3.5 px-4 pt-4 pb-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Checkbox
                  aria-label={`Select ${chapter.name}`}
                  checked={selectedIds.has(chapter.id)}
                  onCheckedChange={(checked) => onSelectChange(chapter, checked)}
                />
                <ChapterNameLink chapter={chapter} className="min-w-0 flex-1" />
              </div>
              <div className="flex items-start gap-4">
                <ChessBoardPreview
                  fen={chapter.preview.fen}
                  lastMove={chapter.preview.lastMove}
                  orientation={readBoardOrientation(chapter.side)}
                  aria-label="Last position of the line"
                  size={140}
                  className="flex-none"
                />
                <div className="flex min-w-0 flex-col items-start gap-2.5 text-body text-muted">
                  <SideChip side={chapter.side} />
                  <span>{formatCount(chapter.drillCount, 'drill')}</span>
                  <span>Added {formatAddedDate(chapter.createdAt)}</span>
                </div>
              </div>
            </div>
            <div className="mt-auto flex justify-end border-t border-border px-2.5 pt-2 pb-2.5">
              <ChapterActions chapter={chapter} menuHandle={menuHandle} />
            </div>
          </Card>
        ))}
      </ul>

      <ChapterMenu handle={menuHandle} onExport={onExport} onDelete={onDelete} />
    </>
  );
}
