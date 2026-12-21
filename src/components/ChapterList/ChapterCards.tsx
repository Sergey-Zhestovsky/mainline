import { memo, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import { readBoardOrientation } from '@/core/training/utils';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { useWindowVirtualList } from '@/hooks/useWindowVirtualList';
import { Card } from '@/ui/Card/Card';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { ChessBoardPreview } from '@/ui/ChessBoardPreview/ChessBoardPreview';
import { createMenuHandle, type TMenuHandle } from '@/ui/Menu/Menu.handle';
import { SideChip } from '@/ui/SideChip/SideChip';
import { cn } from '@/utils/cn';
import { formatCount } from '@/utils/format-count';

import { formatAddedDate } from './chapter-list';
import { ChapterMenu, MemoChapterActions } from './ChapterActions';
import { ChapterNameLink } from './ChapterNameLink';
import type { IChapterListProps } from './types';

/** A row of cards' height before it is measured, with the gap below it. */
const ESTIMATED_ROW_HEIGHT = 295;
/** Rows of cards kept rendered above and below the screen. */
const OVERSCAN = 2;

/** How many cards a row holds from each width up: the md and lg breakpoints. */
const COLUMN_QUERIES = [
  { query: '(min-width: 64rem)', columns: 3 },
  { query: '(min-width: 48rem)', columns: 2 },
] as const;

/** Counts the cards a row holds at the window's width. */
const readColumnCount = () => {
  return COLUMN_QUERIES.find(({ query }) => window.matchMedia(query).matches)?.columns ?? 1;
};

/** Calls the listener when the window crosses a breakpoint. */
const subscribeToColumnCount = (listener: () => void) => {
  const lists = COLUMN_QUERIES.map(({ query }) => window.matchMedia(query));
  for (const list of lists) list.addEventListener('change', listener);

  return () => {
    for (const list of lists) list.removeEventListener('change', listener);
  };
};

/** Splits the chapters into rows of cards. */
const splitIntoRows = (chapters: IChapterRecord[], columns: number) => {
  return Array.from({ length: Math.ceil(chapters.length / columns) }, (_, row) => {
    return chapters.slice(row * columns, (row + 1) * columns);
  });
};

/** Follows how many cards a row holds as the window resizes. */
function useColumnCount() {
  return useSyncExternalStore(subscribeToColumnCount, readColumnCount);
}

interface IChapterCardProps {
  /** The chapter the card shows. */
  chapter: IChapterRecord;
  /** The card's place among all the chapters, counted from 1. */
  position: number;
  /** How many chapters the list has. */
  setSize: number;
  /** Whether the chapter's checkbox is checked. */
  isSelected: boolean;
  /** The shared menu that the card's ⋯ button opens. */
  menuHandle: TMenuHandle<IChapterRecord>;
  /** Called when the chapter's checkbox changes. */
  onSelectChange: (chapter: IChapterRecord, isSelected: boolean) => void;
}

/** Shows one chapter's card. */
function ChapterCard({
  chapter,
  position,
  setSize,
  isSelected,
  menuHandle,
  onSelectChange,
}: IChapterCardProps) {
  return (
    <Card
      role="listitem"
      aria-setsize={setSize}
      aria-posinset={position}
      flush
      className="flex flex-col"
    >
      <div className="flex flex-col gap-3.5 px-4 pt-4 pb-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Checkbox
            aria-label={`Select ${chapter.name}`}
            checked={isSelected}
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
          <div className="flex min-w-0 flex-col items-start gap-1 text-body text-muted">
            <SideChip side={chapter.side} />
            <span>{formatCount(chapter.drillCount, 'drill')}</span>
            <span>Added {formatAddedDate(chapter.createdAt)}</span>
          </div>
        </div>
      </div>
      <div className="mt-auto flex justify-end border-t border-border px-2.5 pt-2 pb-2.5">
        <MemoChapterActions chapter={chapter} menuHandle={menuHandle} />
      </div>
    </Card>
  );
}

const MemoChapterCard = memo(ChapterCard);

/**
 * Lists the chapters as a grid of cards. Each card shows a checkbox, the name, a board with the
 * end of the main line, the target side, drill count and date added, with Train, Learn and a menu
 * of more actions. The name opens the Chapter page. Only the rows of cards on and near the screen
 * are rendered.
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
  const columns = useColumnCount();
  const rows = useMemo(() => splitIntoRows(chapters, columns), [chapters, columns]);
  const listRef = useRef<HTMLDivElement>(null);
  const { virtualizer, scrollMargin, markActiveItem } = useWindowVirtualList(listRef, {
    count: rows.length,
    estimateSize: ESTIMATED_ROW_HEIGHT,
    overscan: OVERSCAN,
    getItemKey: (index) => rows[index]![0]!.id,
  });

  return (
    <>
      <div
        ref={listRef}
        role="list"
        aria-label="Chapters"
        className="relative"
        style={{ height: virtualizer.getTotalSize() }}
        onFocus={(event) => markActiveItem(event.target)}
        onPointerDown={(event) => markActiveItem(event.target)}
      >
        {virtualizer.getVirtualItems().map((item) => (
          <div
            key={item.key}
            ref={virtualizer.measureElement}
            data-index={item.index}
            role="none"
            // The gap below a row is part of it, so measuring the row includes the gap.
            className={cn(
              'absolute top-0 left-0 grid w-full gap-5',
              item.index < rows.length - 1 && 'pb-5',
            )}
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              transform: `translateY(${item.start - scrollMargin}px)`,
            }}
          >
            {rows[item.index]!.map((chapter, column) => (
              <MemoChapterCard
                key={chapter.id}
                chapter={chapter}
                position={item.index * columns + column + 1}
                setSize={chapters.length}
                isSelected={selectedIds.has(chapter.id)}
                menuHandle={menuHandle}
                onSelectChange={onSelectChange}
              />
            ))}
          </div>
        ))}
      </div>

      <ChapterMenu handle={menuHandle} onExport={onExport} onDelete={onDelete} />
    </>
  );
}
