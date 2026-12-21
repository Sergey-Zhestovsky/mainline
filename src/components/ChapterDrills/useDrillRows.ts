import { useEffect, useState } from 'react';

import { describeDrillEnd, formatDrillMoves } from '@/core/pgn/notation';
import { pgnParser } from '@/core/pgn/pgn-parser';
import type { IDrill } from '@/core/pgn/types';

/** A drill as its row shows it. */
export interface IDrillRow {
  /** The drill itself. */
  drill: IDrill;
  /** Its last moves, such as "… 9.Qd2 O-O 10.O-O-O Nbd7". Tells the chapter's drills apart. */
  name: string;
  /** How many numbered moves it has. */
  moveCount: number;
  /** All its moves, with their numbers. */
  moves: string;
}

/** The rows of a chapter's drills, or why its PGN could not be read. */
export interface IUseDrillRowsResult {
  /**
   * One row per drill, in the order the PGN gives them. Empty until the first read. After the PGN
   * changes, the previous rows stay until the new ones are read, so the list doesn't flash empty.
   */
  rows: IDrillRow[];
  /** Why the PGN could not be read, ready to show. Null when it was read. */
  error: string | null;
}

/** How many of a drill's last numbered moves name it. */
const DRILL_NAME_MOVE_COUNT = 2;

/** Shown when the parser or the row building failed, rather than the PGN. */
const READ_FAILED_MESSAGE = 'Something went wrong while reading the PGN. Reload the page.';

/** Converts a drill into the text its row shows. */
const toDrillRow = (drill: IDrill): IDrillRow => {
  const end = describeDrillEnd(drill, DRILL_NAME_MOVE_COUNT);

  return {
    drill,
    name: `${end.isCut ? '… ' : ''}${end.text}`,
    moveCount: end.moveCount,
    moves: formatDrillMoves(drill),
  };
};

/** Parses a chapter's PGN into its drill rows, again each time the PGN changes. */
export function useDrillRows(pgn: string): IUseDrillRowsResult {
  const [read, setRead] = useState<IUseDrillRowsResult | null>(null);

  useEffect(() => {
    // Set when the PGN changes or the page closes, so a late answer is dropped.
    let isStale = false;

    pgnParser
      .processPgn(pgn)
      .then((result): IUseDrillRowsResult => {
        if (!result.ok) return { rows: [], error: result.error.message };
        return { rows: result.drills.map(toDrillRow), error: null };
      })
      // Catches a failed parse and a failure while building the rows alike.
      .then(
        (next) => {
          if (!isStale) setRead(next);
        },
        () => {
          if (!isStale) setRead({ rows: [], error: READ_FAILED_MESSAGE });
        },
      );

    return () => {
      isStale = true;
    };
  }, [pgn]);

  return read ?? { rows: [], error: null };
}
