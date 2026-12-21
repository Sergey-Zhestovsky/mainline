import { memo, type Ref } from 'react';

import { buildBoardPreview } from '@/core/pgn/preview';
import type { IBoardPreview, IDrill } from '@/core/pgn/types';
import { readBoardOrientation } from '@/core/training/utils';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { ChessBoardPreview } from '@/ui/ChessBoardPreview/ChessBoardPreview';
import { TooltipTrigger } from '@/ui/Tooltip/Tooltip';
import type { TTooltipHandle } from '@/ui/Tooltip/Tooltip.handle';
import { cn } from '@/utils/cn';
import { formatCount } from '@/utils/format-count';

import { type IDrillRowActionsProps, MemoDrillRowActions } from './DrillRowActions';

/**
 * Where each drill ends, found when its row first shows. Rows of a long list that never show cost
 * nothing.
 *
 * `useDrillRows` parses the PGN once and keeps rows in state, and each row holds its drill.
 * The map is keyed by the drill, and an entry stays for as long as useDrillRows keeps the drill
 * in state.
 */
const drillEnds = new WeakMap<IDrill, IBoardPreview>();

/** Finds where a drill ends, once per drill. */
const readDrillEnd = (drill: IDrill) => {
  let end = drillEnds.get(drill);

  if (!end) {
    end = buildBoardPreview(drill);
    drillEnds.set(drill, end);
  }

  return end;
};

export interface IDrillRowItemProps extends IDrillRowActionsProps {
  /** Lets the list measure the row's real height. */
  ref: Ref<HTMLLIElement>;
  /** The row's place in the list, counted from 0. */
  index: number;
  /** How many drills the list has. */
  setSize: number;
  /** How far down the list the row starts, in pixels. */
  offset: number;
  /** Whether the drill's checkbox is checked. */
  isSelected: boolean;
  /** Called with the drill's key when its checkbox changes. */
  onSelectChange: (key: string, isSelected: boolean) => void;
  /** The shared tooltip that shows the drill's board bigger. */
  boardTooltipHandle: TTooltipHandle<IBoardPreview>;
}

/**
 * Shows one drill: its checkbox, a board of its last position, its name, length and moves, with
 * Train, Learn and more actions.
 */
function DrillRowItem({
  ref,
  index,
  setSize,
  offset,
  isSelected,
  onSelectChange,
  boardTooltipHandle,
  ...actionsProps
}: IDrillRowItemProps) {
  const row = actionsProps.row;
  const end = readDrillEnd(row.drill);

  return (
    <li
      ref={ref}
      data-index={index}
      // Only some rows are in the page, so each says where it is in the whole list.
      aria-setsize={setSize}
      aria-posinset={index + 1}
      className={cn(
        'absolute top-0 left-0 flex w-full items-center gap-4 py-3 pr-3 pl-5',
        index > 0 && 'border-t border-border',
      )}
      style={{ transform: `translateY(${offset}px)` }}
    >
      <Checkbox
        aria-label={`Select ${row.name}`}
        checked={isSelected}
        onCheckedChange={(checked) => onSelectChange(row.drill.key, checked)}
      />

      <TooltipTrigger
        handle={boardTooltipHandle}
        delay={200}
        payload={end}
        className="w-16 flex-none"
      >
        <ChessBoardPreview
          fen={end.fen}
          lastMove={end.lastMove}
          orientation={readBoardOrientation(actionsProps.chapter.side)}
          aria-label="Last position of the drill"
        />
      </TooltipTrigger>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate font-serif text-lead">{row.name}</span>
        <div className="flex min-w-0 items-baseline gap-2 text-help text-muted">
          <span className="flex-none">{formatCount(row.moveCount, 'move')}</span>
          <span aria-hidden="true" className="flex-none">
            ·
          </span>
          <p title={row.moves} className="m-0 min-w-0 truncate font-mono text-pgn-sm">
            {row.moves}
          </p>
        </div>
      </div>

      <MemoDrillRowActions {...actionsProps} />
    </li>
  );
}

/** Skips rendering rows whose props stay the same, such as when another row is checked. */
export const MemoDrillRowItem = memo(DrillRowItem);
