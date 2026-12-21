import { memo } from 'react';

import { StartSessionTrigger } from '@/components/StartSession/StartSessionTrigger';
import { ESessionType } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { Button } from '@/ui/Button/Button';
import { IconButton } from '@/ui/IconButton/IconButton';
import { GraduationCapIcon, MoreIcon, PlayIcon } from '@/ui/icons/icons';
import { MenuTrigger } from '@/ui/Menu/Menu';
import type { TMenuHandle } from '@/ui/Menu/Menu.handle';

import type { IDrillRow } from './useDrillRows';

export interface IDrillRowActionsProps {
  /** The chapter the drill belongs to. Train and Learn start a session on it. */
  chapter: IChapterRecord;
  /** The drill the actions act on. */
  row: IDrillRow;
  /** Opens the list's menu with Export PGN and Delete for the drill. */
  menuHandle: TMenuHandle<IDrillRow>;
}

/** Shows a drill's Train and Learn buttons and the button that opens its menu. */
function DrillRowActions({ chapter, row, menuHandle }: IDrillRowActionsProps) {
  const drillKeys = [row.drill.key];

  return (
    <div className="flex flex-none items-center gap-1">
      <StartSessionTrigger
        type={ESessionType.Train}
        chapters={[chapter]}
        drillKeys={drillKeys}
        trigger={
          <Button variant="secondary" size="small" icon={PlayIcon} aria-label={`Train ${row.name}`}>
            Train
          </Button>
        }
      />
      <StartSessionTrigger
        type={ESessionType.Learn}
        chapters={[chapter]}
        drillKeys={drillKeys}
        trigger={
          <Button
            variant="text"
            size="small"
            icon={GraduationCapIcon}
            aria-label={`Learn ${row.name}`}
          >
            Learn
          </Button>
        }
      />
      <MenuTrigger
        handle={menuHandle}
        payload={row}
        trigger={<IconButton icon={MoreIcon} aria-label={`More actions for ${row.name}`} />}
      />
    </div>
  );
}

export const MemoDrillRowActions = memo(DrillRowActions);
