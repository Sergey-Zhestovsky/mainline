import { defaultRangeExtractor, type Range, useWindowVirtualizer } from '@tanstack/react-virtual';
import { memo, useCallback, useLayoutEffect, useRef, useState, type Ref } from 'react';

import { StartSessionTrigger } from '@/components/StartSession/StartSessionTrigger';
import { ESessionType } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { Button } from '@/ui/Button/Button';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { IconButton } from '@/ui/IconButton/IconButton';
import { FileIcon, GraduationCapIcon, MoreIcon, PlayIcon, TrashIcon } from '@/ui/icons/icons';
import { Menu, MenuItem, MenuTrigger } from '@/ui/Menu/Menu';
import { createMenuHandle, type TMenuHandle } from '@/ui/Menu/Menu.handle';
import { cn } from '@/utils/cn';
import { formatCount } from '@/utils/format-count';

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

/** A row's height before it is measured: a drill's name and moves, one line each. */
const ESTIMATED_ROW_HEIGHT = 72;

/** Rows kept rendered above and below the screen, so scrolling and Tab find them ready. */
const OVERSCAN = 8;

interface IDrillRowActionsProps {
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

const MemoDrillRowActions = memo(DrillRowActions);

interface IDrillRowItemProps extends IDrillRowActionsProps {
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
}

/** Shows one drill: its checkbox, name, length and moves, with Train, Learn and more actions. */
function DrillRowItem({
  ref,
  index,
  setSize,
  offset,
  isSelected,
  onSelectChange,
  ...actionsProps
}: IDrillRowItemProps) {
  const row = actionsProps.row;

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

const MemoDrillRowItem = memo(DrillRowItem);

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
              onSelectChange={onSelectChange}
            />
          );
        })}
      </ul>

      <Menu handle={menuHandle}>
        {(row) =>
          row && (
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
          )
        }
      </Menu>
    </>
  );
}
