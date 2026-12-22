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
        'block rounded-[4px] p-(--move-padding) font-medium',
        cell.isLast && 'bg-move-list-last',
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
        // A row is one line of text plus the cell padding above and below it. The box fits 8 whole
        // rows, or 4 on short screens.
        className="flex h-[calc(8*(1lh+2*var(--move-padding)))] flex-col-reverse overflow-y-auto rounded-[10px] bg-sunken text-pgn [--move-padding:--spacing(1.5)] [@media(max-height:800px)]:h-[calc(4*(1lh+2*var(--move-padding)))]"
      >
        {/* Reversed, so the newest move stays in view at the bottom. The auto margin keeps a short
            list at the top; unlike justify-end, it gives way when the list overflows, so the
            list can still scroll. */}
        <ol className="mb-auto">
          {rows.map((row, index) => (
            <li
              key={row.moveNumber}
              className={cn(
                'grid grid-cols-[28px_72px_72px] gap-x-1 px-4',
                index % 2 === 0 && 'bg-move-list-stripe',
              )}
            >
              <span className="py-(--move-padding) text-muted">{row.moveNumber}.</span>
              <MoveCell cell={row.white} />
              <MoveCell cell={row.black} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
