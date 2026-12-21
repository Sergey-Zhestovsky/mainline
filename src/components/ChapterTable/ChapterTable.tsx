import { Link, useSearch } from '@tanstack/react-router';
import { type ReactNode, useState } from 'react';

import { StartSessionTrigger } from '@/components/StartSession/StartSessionTrigger';
import { ESessionType } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { Button } from '@/ui/Button/Button';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { IconButton } from '@/ui/IconButton/IconButton';
import { FileIcon, GraduationCapIcon, MoreIcon, PlayIcon, TrashIcon } from '@/ui/icons/icons';
import { Menu, MenuItem, MenuTrigger } from '@/ui/Menu/Menu';
import { createMenuHandle } from '@/ui/Menu/Menu.handle';
import { SideChip } from '@/ui/SideChip/SideChip';
import { cn } from '@/utils/cn';

import { formatAddedDate } from './chapter-list';

export interface IChapterTableProps {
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

/**
 * Lists the chapters in a table. Each row shows a checkbox, name, target side, drill count and
 * date added, with Train, Learn and a menu of more actions. The name opens the Chapter page.
 */
export function ChapterTable({
  chapters,
  selectedIds,
  onSelectChange,
  onExport,
  onDelete,
}: IChapterTableProps) {
  // Carried to the Chapter page, so its back link returns to the same list.
  const homeSearch = useSearch({ from: '/' });
  // One menu serves every row, so a long list mounts no menu of its own per chapter.
  const [menuHandle] = useState(() => createMenuHandle<IChapterRecord>());

  return (
    // Below lg the table may be wider than the page, so it scrolls sideways in this box. Its header
    // row then can't stick to the page.
    <div className="max-lg:overflow-x-auto">
      <table className="w-full min-w-190 table-fixed border-separate border-spacing-0 text-text">
        {/* Sticks below Home's title row. */}
        <thead className="sticky top-[calc(var(--header-height)+var(--title-row-height,0px))] z-10">
          <tr>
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
        <tbody className="[&>tr:last-child>*]:border-b-[1.5px] [&>tr:last-child>*:first-child]:rounded-bl-lg [&>tr:last-child>*:last-child]:rounded-br-lg">
          {chapters.map((chapter) => (
            <tr key={chapter.id}>
              <td className={cn(cellClasses, 'pr-0')}>
                <Checkbox
                  aria-label={`Select ${chapter.name}`}
                  checked={selectedIds.has(chapter.id)}
                  onCheckedChange={(checked) => onSelectChange(chapter, checked)}
                />
              </td>
              <th scope="row" className={cn(cellClasses, 'font-normal')}>
                <Link
                  to="/chapters/$chapterId"
                  params={{ chapterId: chapter.id }}
                  state={{ homeSearch }}
                  title={chapter.name}
                  className="block truncate rounded-sm font-serif text-lead text-text no-underline decoration-1 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
                >
                  {chapter.name}
                </Link>
              </th>
              <td className={cellClasses}>
                <SideChip side={chapter.side} />
              </td>
              <td className={cn(cellClasses, 'text-right text-body tabular-nums')}>
                {chapter.drillCount}
              </td>
              <td className={cn(cellClasses, 'text-body text-muted')}>
                {formatAddedDate(chapter.createdAt)}
              </td>
              <td className={cn(cellClasses, 'text-right')}>
                <div className="inline-flex items-center gap-1">
                  <StartSessionTrigger
                    type={ESessionType.Train}
                    chapters={[chapter]}
                    trigger={
                      <Button
                        variant="secondary"
                        size="small"
                        icon={PlayIcon}
                        aria-label={`Train ${chapter.name}`}
                      >
                        Train
                      </Button>
                    }
                  />
                  <StartSessionTrigger
                    type={ESessionType.Learn}
                    chapters={[chapter]}
                    trigger={
                      <Button
                        variant="text"
                        size="small"
                        icon={GraduationCapIcon}
                        aria-label={`Learn ${chapter.name}`}
                      >
                        Learn
                      </Button>
                    }
                  />
                  <MenuTrigger
                    handle={menuHandle}
                    payload={chapter}
                    trigger={
                      <IconButton icon={MoreIcon} aria-label={`More actions for ${chapter.name}`} />
                    }
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Menu handle={menuHandle}>
        {(chapter) => {
          if (!chapter) return null;
          return (
            <>
              <MenuItem icon={FileIcon} onClick={() => onExport(chapter)}>
                Export PGN
              </MenuItem>
              <MenuItem icon={TrashIcon} danger onClick={() => onDelete(chapter)}>
                Delete chapter…
              </MenuItem>
            </>
          );
        }}
      </Menu>
    </div>
  );
}
