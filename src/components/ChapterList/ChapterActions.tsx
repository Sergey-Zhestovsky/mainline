import { memo } from 'react';

import { StartSessionTrigger } from '@/components/StartSession/StartSessionTrigger';
import { ESessionType } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { Button } from '@/ui/Button/Button';
import { IconButton } from '@/ui/IconButton/IconButton';
import { FileIcon, GraduationCapIcon, MoreIcon, PlayIcon, TrashIcon } from '@/ui/icons/icons';
import { Menu, MenuItem, MenuTrigger } from '@/ui/Menu/Menu';
import type { TMenuHandle } from '@/ui/Menu/Menu.handle';

export interface IChapterActionsProps {
  /** The chapter the buttons act on. */
  chapter: IChapterRecord;
  /** The shared menu that the ⋯ button opens, with this chapter. */
  menuHandle: TMenuHandle<IChapterRecord>;
}

/** Shows a chapter's Train and Learn buttons and its ⋯ button, on a table row or a card. */
function ChapterActions({ chapter, menuHandle }: IChapterActionsProps) {
  return (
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
        trigger={<IconButton icon={MoreIcon} aria-label={`More actions for ${chapter.name}`} />}
      />
    </div>
  );
}

export const MemoChapterActions = memo(ChapterActions);

export interface IChapterMenuProps {
  /** Ties the menu to the ⋯ buttons that open it. */
  handle: TMenuHandle<IChapterRecord>;
  /** Called by Export PGN. */
  onExport: (chapter: IChapterRecord) => void;
  /** Called by Delete. The page asks to confirm. */
  onDelete: (chapter: IChapterRecord) => void;
}

/**
 * Shows the more-actions menu of the chapter whose ⋯ button opened it. One menu serves every
 * chapter, so a long list mounts no menu of its own per chapter.
 */
export function ChapterMenu({ handle, onExport, onDelete }: IChapterMenuProps) {
  return (
    <Menu handle={handle}>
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
  );
}
