import type { VirtualItem } from '@tanstack/react-virtual';
import { memo, type ReactNode, type Ref, useRef, useState } from 'react';

import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { useWindowVirtualList } from '@/hooks/useWindowVirtualList';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { createMenuHandle, type TMenuHandle } from '@/ui/Menu/Menu.handle';
import { SideChip } from '@/ui/SideChip/SideChip';
import { cn } from '@/utils/cn';

import { formatAddedDate } from './chapter-list';
import { ChapterMenu, MemoChapterActions } from './ChapterActions';
import { ChapterNameLink } from './ChapterNameLink';
import type { IChapterListProps } from './types';

/** A row's height before it is measured. */
const ESTIMATED_ROW_HEIGHT = 69;
/** Rows kept rendered above and below the screen, so scrolling and Tab find them ready. */
const OVERSCAN = 8;
/** How many columns the table has. A spacer row spans them all. */
const COLUMN_COUNT = 6;

// The cells draw the table's frame themselves: its outer border, its rounded corners and its
// background. A card around it would be drawn over by the sticky header's background.
const cellClasses = `border-b border-border bg-surface px-4 py-3 text-left align-middle first:border-l-[1.5px] first:pl-6 last:border-r-[1.5px] last:pr-3`;

interface IHeaderCellProps {
  /** The column's width, such as "w-[34.4%]", and other classes for the cell. */
  className: string;
  /** Lines the label up at the end, for a column of numbers. */
  alignEnd?: boolean;
  /** The column's label. */
  children: ReactNode;
}

/**
 * Shows a column's label in the sticky header row. The cell itself is page background, and a box
 * inside it draws the frame. So rows scrolling under the header don't show past its rounded
 * corners.
 */
function HeaderCell({ className, alignEnd = false, children }: IHeaderCellProps) {
  return (
    <th scope="col" className={cn('group bg-bg p-0 font-normal', className)}>
      <div
        className={cn(
          'flex min-h-10 items-center border-t-[1.5px] border-b border-border bg-surface px-4 text-caption text-muted',
          'group-first:rounded-tl-lg group-first:border-l-[1.5px] group-first:pl-6',
          'group-last:rounded-tr-lg group-last:border-r-[1.5px] group-last:pr-3',
          alignEnd && 'justify-end',
        )}
      >
        {children}
      </div>
    </th>
  );
}

/** A spacer that stands in for rows that aren't rendered. */
interface ISpacerSlot {
  /** Tells this spacer apart from the others in the list. */
  key: string;
  /** The height of the rows it stands in for, in pixels. */
  height: number;
}

/** Places the rendered rows in the table, with spacers in the gaps before, between and after them. */
const placeRows = (items: VirtualItem[], totalSize: number, scrollMargin: number) => {
  const slots: (VirtualItem | ISpacerSlot)[] = [];
  // Where the last placed row ends. The rendered rows may have a gap between them, when the
  // active row is kept far from the others.
  let placedEnd = scrollMargin;

  for (const item of items) {
    if (item.start > placedEnd) {
      slots.push({ key: `gap-${item.key}`, height: item.start - placedEnd });
    }

    slots.push(item);
    placedEnd = item.end;
  }

  const endGap = totalSize + scrollMargin - placedEnd;
  if (endGap > 0) slots.push({ key: 'gap-end', height: endGap });
  return slots;
};

interface IChapterRowProps {
  /** Lets the table measure the row's real height. */
  ref: Ref<HTMLTableRowElement>;
  /** The row's place in the list, counted from 0. */
  index: number;
  /** Whether it is the table's last row, which draws the frame's bottom edge. */
  isLast: boolean;
  /** The chapter the row shows. */
  chapter: IChapterRecord;
  /** Whether the chapter's checkbox is checked. */
  isSelected: boolean;
  /** The shared menu that the row's ⋯ button opens. */
  menuHandle: TMenuHandle<IChapterRecord>;
  /** Called when the chapter's checkbox changes. */
  onSelectChange: (chapter: IChapterRecord, isSelected: boolean) => void;
}

/** Shows one chapter's row. */
function ChapterRow({
  ref,
  index,
  isLast,
  chapter,
  isSelected,
  menuHandle,
  onSelectChange,
}: IChapterRowProps) {
  // The last row draws the bottom edge of the table's frame.
  const cells = cn(
    cellClasses,
    isLast && 'border-b-[1.5px] first:rounded-bl-lg last:rounded-br-lg',
  );

  return (
    <tr
      ref={ref}
      data-index={index}
      // Only some rows are in the page, so each says where it is. The header row is the first.
      aria-rowindex={index + 2}
    >
      <td className={cn(cells, 'pr-0')}>
        <Checkbox
          aria-label={`Select ${chapter.name}`}
          checked={isSelected}
          onCheckedChange={(checked) => onSelectChange(chapter, checked)}
        />
      </td>
      <th scope="row" className={cn(cells, 'font-normal')}>
        <ChapterNameLink chapter={chapter} />
      </th>
      <td className={cells}>
        <SideChip side={chapter.side} />
      </td>
      <td className={cn(cells, 'text-right text-body tabular-nums')}>{chapter.drillCount}</td>
      <td className={cn(cells, 'text-body text-muted')}>{formatAddedDate(chapter.createdAt)}</td>
      <td className={cn(cells, 'text-right')}>
        <MemoChapterActions chapter={chapter} menuHandle={menuHandle} />
      </td>
    </tr>
  );
}

const MemoChapterRow = memo(ChapterRow);

interface ISpacerRowProps {
  /** The height of the rows it stands in for, in pixels. */
  height: number;
}

/** Takes the place of rows that aren't rendered, so the table keeps its full height. */
function SpacerRow({ height }: ISpacerRowProps) {
  return (
    <tr aria-hidden="true">
      <td colSpan={COLUMN_COUNT} className="p-0" style={{ height }} />
    </tr>
  );
}

/**
 * Lists the chapters in a table. Each row shows a checkbox, name, target side, drill count and
 * date added, with Train, Learn and a menu of more actions. The name opens the Chapter page.
 * Only the rows on and near the screen are rendered; spacer rows stand in for the rest, so the
 * columns and the sticky header keep working as in a whole table.
 */
export function ChapterTable({
  chapters,
  selectedIds,
  onSelectChange,
  onExport,
  onDelete,
}: IChapterListProps) {
  // One menu serves every row, so a long list mounts no menu of its own per chapter.
  const [menuHandle] = useState(() => createMenuHandle<IChapterRecord>());
  const listRef = useRef<HTMLTableSectionElement>(null);
  const { virtualizer, scrollMargin, markActiveItem } = useWindowVirtualList(listRef, {
    count: chapters.length,
    estimateSize: ESTIMATED_ROW_HEIGHT,
    overscan: OVERSCAN,
    getItemKey: (index) => chapters[index]!.id,
  });

  return (
    // Below lg the table may be wider than the page, so it scrolls sideways in this box. Its header
    // row then can't stick to the page.
    <div className="max-lg:overflow-x-auto">
      <table
        aria-rowcount={chapters.length + 1}
        className="w-full min-w-190 table-fixed border-separate border-spacing-0 text-text"
      >
        <thead className="sticky top-[calc(var(--header-height)+var(--title-row-height,0px))] z-10">
          <tr aria-rowindex={1}>
            <HeaderCell className="w-[4.6%]">
              <span className="sr-only">Select</span>
            </HeaderCell>
            <HeaderCell className="w-[34.4%]">Chapter</HeaderCell>
            <HeaderCell className="w-[9.5%]">Target side</HeaderCell>
            <HeaderCell className="w-[9.4%]" alignEnd>
              Drills
            </HeaderCell>
            <HeaderCell className="w-[16.2%]">Added</HeaderCell>
            <HeaderCell className="w-[25.9%]">
              <span className="sr-only">Actions</span>
            </HeaderCell>
          </tr>
        </thead>

        <tbody
          ref={listRef}
          onFocus={(event) => markActiveItem(event.target)}
          onPointerDown={(event) => markActiveItem(event.target)}
        >
          {placeRows(virtualizer.getVirtualItems(), virtualizer.getTotalSize(), scrollMargin).map(
            (slot) => {
              if ('height' in slot) return <SpacerRow key={slot.key} height={slot.height} />;
              const chapter = chapters[slot.index]!;
              return (
                <MemoChapterRow
                  key={slot.key}
                  ref={virtualizer.measureElement}
                  index={slot.index}
                  isLast={slot.index === chapters.length - 1}
                  chapter={chapter}
                  isSelected={selectedIds.has(chapter.id)}
                  menuHandle={menuHandle}
                  onSelectChange={onSelectChange}
                />
              );
            },
          )}
        </tbody>
      </table>

      <ChapterMenu handle={menuHandle} onExport={onExport} onDelete={onDelete} />
    </div>
  );
}
