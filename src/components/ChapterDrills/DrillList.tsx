import { defaultRangeExtractor, type Range, useWindowVirtualizer } from '@tanstack/react-virtual';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import type { IBoardPreview } from '@/core/pgn/types';
import { readBoardOrientation } from '@/core/training/utils';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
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
  const listRef = useRef<HTMLUListElement>(null);
  // How far down the page the list starts.
  const [scrollMargin, setScrollMargin] = useState(0);
  // The drill the user last focused or pressed. Its row stays rendered after it scrolls away.
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const activeIndex = rows.findIndex((row) => row.drill.key === activeKey);
  // One menu serves every row, so a row mounts no menu of its own.
  const [menuHandle] = useState(() => createMenuHandle<IDrillRow>());
  // One tooltip shows any row's board bigger.
  const [boardTooltipHandle] = useState(() => createTooltipHandle<IBoardPreview>());

  // Measured again when the page's layout changes, such as when the title wraps.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const measure = () => setScrollMargin(list.getBoundingClientRect().top + window.scrollY);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, []);

  // Keeps the active row rendered. The start dropdown or the menu may be placed against its
  // button, and it may hold focus. Unmounting it would lose them.
  const rangeExtractor = useCallback(
    (range: Range) => {
      const indexes = defaultRangeExtractor(range);
      if (activeIndex < 0 || indexes.includes(activeIndex)) return indexes;
      return [...indexes, activeIndex].sort((a, b) => a - b);
    },
    [activeIndex],
  );

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    overscan: OVERSCAN,
    scrollMargin,
    getItemKey: (index) => rows[index]!.drill.key,
    rangeExtractor,
  });

  /** Marks the row an event happened in as the active one. Events from a popup are skipped. */
  const markActiveRow = (target: EventTarget) => {
    if (!(target instanceof Element)) return;
    const item = target.closest<HTMLElement>('li[data-index]');
    const row = item && rows[Number(item.dataset.index)];
    if (row) setActiveKey(row.drill.key);
  };

  return (
    <>
      <ul
        ref={listRef}
        className="relative m-0 list-none p-0"
        style={{ height: virtualizer.getTotalSize() }}
        onFocus={(event) => markActiveRow(event.target)}
        onPointerDown={(event) => markActiveRow(event.target)}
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
