import { useRef, useState } from 'react';

import type { IBoardPreview } from '@/core/pgn/types';
import { readBoardOrientation } from '@/core/training/utils';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { useWindowVirtualList } from '@/hooks/useWindowVirtualList';
import { ChessBoardPreview } from '@/ui/ChessBoardPreview/ChessBoardPreview';
import { FileIcon, TrashIcon } from '@/ui/icons/icons';
import { Menu, MenuItem } from '@/ui/Menu/Menu';
import { createMenuHandle } from '@/ui/Menu/Menu.handle';
import { Tooltip } from '@/ui/Tooltip/Tooltip';
import { createTooltipHandle } from '@/ui/Tooltip/Tooltip.handle';

import { MemoDrillRowItem } from './DrillRowItem';
import type { IDrillRow } from './useDrillRows';

export interface IDrillListProps {
  /** The chapter the drills belong to. Train and Learn start a session on it. */
  chapter: IChapterRecord;
  /** The drills to list, in the order the PGN gives them. */
  rows: IDrillRow[];
  /** The keys of the checked drills. */
  selectedKeys: ReadonlySet<string>;
  /**
   * Called with a drill's key when its checkbox changes. Keep its identity across renders, like
   * the other handlers, so rows that didn't change skip rendering.
   */
  onSelectChange: (key: string, isSelected: boolean) => void;
  /** Called by Export PGN in a drill's menu. */
  onExport: (row: IDrillRow) => void;
  /** Called by Delete in a drill's menu. The caller asks to confirm. */
  onDelete: (row: IDrillRow) => void;
}

/** A row's height before it is measured: its board, with the drill's name and moves beside it. */
const ESTIMATED_ROW_HEIGHT = 89;
/** Rows kept rendered above and below the screen, so scrolling and Tab find them ready. */
const OVERSCAN = 8;

/**
 * Lists a chapter's drills, rendering only the rows on and near the screen, so a chapter of
 * thousands of drills opens as fast as a short one. The page itself scrolls.
 */
export function DrillList({
  chapter,
  rows,
  selectedKeys,
  onSelectChange,
  onExport,
  onDelete,
}: IDrillListProps) {
  // One menu serves every row, so a row mounts no menu of its own.
  const [menuHandle] = useState(() => createMenuHandle<IDrillRow>());
  // One tooltip shows any row's board bigger.
  const [boardTooltipHandle] = useState(() => createTooltipHandle<IBoardPreview>());

  const listRef = useRef<HTMLUListElement>(null);
  const { virtualizer, scrollMargin, markActiveItem } = useWindowVirtualList(listRef, {
    count: rows.length,
    estimateSize: ESTIMATED_ROW_HEIGHT,
    overscan: OVERSCAN,
    getItemKey: (index) => rows[index]!.drill.key,
  });

  return (
    <>
      <ul
        ref={listRef}
        className="relative m-0 list-none p-0"
        style={{ height: virtualizer.getTotalSize() }}
        onFocus={(event) => markActiveItem(event.target)}
        onPointerDown={(event) => markActiveItem(event.target)}
      >
        {virtualizer.getVirtualItems().map((item) => {
          const row = rows[item.index]!;
          return (
            <MemoDrillRowItem
              key={item.key}
              ref={virtualizer.measureElement}
              index={item.index}
              setSize={rows.length}
              offset={item.start - scrollMargin}
              chapter={chapter}
              row={row}
              isSelected={selectedKeys.has(row.drill.key)}
              menuHandle={menuHandle}
              boardTooltipHandle={boardTooltipHandle}
              onSelectChange={onSelectChange}
            />
          );
        })}
      </ul>

      <Tooltip handle={boardTooltipHandle}>
        {(end) => {
          if (!end) return null;
          return (
            <ChessBoardPreview
              fen={end.fen}
              lastMove={end.lastMove}
              orientation={readBoardOrientation(chapter.side)}
              aria-label="Last position of the drill"
              size={240}
            />
          );
        }}
      </Tooltip>

      <Menu handle={menuHandle}>
        {(row) => {
          if (!row) return null;
          return (
            <>
              <MenuItem icon={FileIcon} onClick={() => onExport(row)}>
                Export PGN
              </MenuItem>
              {/* A chapter's last drill can't be deleted. */}
              <MenuItem
                icon={TrashIcon}
                danger
                disabled={rows.length < 2}
                onClick={() => onDelete(row)}
              >
                Delete drill…
              </MenuItem>
            </>
          );
        }}
      </Menu>
    </>
  );
}
