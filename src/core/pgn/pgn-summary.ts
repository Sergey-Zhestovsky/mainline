import { pgnParser } from './pgn-parser';
import type { IPgnError } from './types';

/** What a PGN's drills come down to, for storing next to the PGN and querying without parsing. */
export interface IPgnSummary {
  /** How many drills the PGN gives. */
  drillCount: number;
  /** The line key of every drill, each once. */
  lineKeys: string[];
}

export type TPgnSummaryResult =
  { ok: true; summary: IPgnSummary } | { ok: false; error: IPgnError };

/**
 * Parses a PGN and counts its drills and their line keys. Every save of a chapter's PGN goes
 * through here, so the stored counts always match the PGN.
 */
export const summarizePgn = async (pgn: string): Promise<TPgnSummaryResult> => {
  const parsed = await pgnParser.processPgn(pgn);
  if (!parsed.ok) return parsed;

  const lineKeys = [...new Set(parsed.drills.map((drill) => drill.key))];
  return { ok: true, summary: { drillCount: parsed.drills.length, lineKeys } };
};
