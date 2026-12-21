import { cn } from '@/utils/cn';

import type { IMoveCell, IMoveRow } from './training-session';

export interface IMoveListProps {
  /** The moves played, in numbered rows. */
  rows: IMoveRow[];
}

/** Shows one move, the move to come as "…", or an empty cell. */
function MoveCell({ cell }: { cell: IMoveCell | null }) {
  if (!cell) return <span />;

  return (
    <span
      className={cn(
        'block rounded-[4px] px-1.5 py-px',
        cell.isLast && 'bg-chip',
        cell.san === null && 'text-muted',
      )}
    >
      {cell.san ?? '…'}
    </span>
  );
}

/**
 * Lists the moves played in a box of fixed height. The newest move stays in view at the bottom,
 * and older ones scroll away.
 */
export function MoveList({ rows }: IMoveListProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-label text-muted">Moves</p>
      <div
        role="log"
        aria-label="Moves"
        className="flex h-[calc(8*(1.45em+2px))] flex-col-reverse justify-end overflow-y-auto rounded-[10px] bg-sunken text-pgn [@media(max-height:800px)]:h-[calc(4*(1.45em+2px))]"
      >
        <ol>
          {rows.map((row, index) => (
            <li
              key={row.moveNumber}
              className={cn(
                'grid grid-cols-[28px_72px_72px] gap-x-1 px-2.5',
                index % 2 === 0 && 'bg-muted/3',
              )}
            >
              <span className="py-px text-muted">{row.moveNumber}.</span>
              <MoveCell cell={row.white} />
              <MoveCell cell={row.black} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
