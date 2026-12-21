import { Link, useSearch } from '@tanstack/react-router';
import { useState } from 'react';

import { StartSessionTrigger } from '@/components/StartSession/StartSessionTrigger';
import { ESessionType } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { Button } from '@/ui/Button/Button';
import { Card } from '@/ui/Card/Card';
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

const cellClasses = `border-b border-border px-4 py-3 text-left align-middle first:pl-6 last:pr-3`;
const headerClasses = `text-caption text-muted`;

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
    <Card flush className="overflow-x-auto">
      <table className="w-full min-w-190 table-fixed border-separate border-spacing-0">
        <thead>
          <tr>
            <th scope="col" className={cn(cellClasses, 'w-[4.6%] pr-0')}>
              <span className="sr-only">Select</span>
            </th>
            <th scope="col" className={cn(cellClasses, headerClasses, 'w-[34.4%]')}>
              Chapter
            </th>
            <th scope="col" className={cn(cellClasses, headerClasses, 'w-[9.5%]')}>
              Target side
            </th>
            <th scope="col" className={cn(cellClasses, headerClasses, 'w-[9.4%] text-right')}>
              Drills
            </th>
            <th scope="col" className={cn(cellClasses, headerClasses, 'w-[16.2%]')}>
              Added
            </th>
            <th scope="col" className={cn(cellClasses, 'w-[25.9%]')}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="[&>tr:last-child>*]:border-b-0">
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
    </Card>
  );
}
