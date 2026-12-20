import type { Position } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import {
  ChildNode,
  emptyHeaders,
  makePgn,
  Node,
  parsePgn as buildGames,
  type Game,
  type PgnNodeData,
} from 'chessops/pgn';
import { parseSan } from 'chessops/san';

import { formatUci } from '@/core/chess/chess';

import { extractDrills } from './internal/extract';
import {
  extendLineKey,
  finishLineKey,
  startLineKey,
  type TLineKeyState,
} from './internal/line-key';
import { createStartPosition, normalizePgn } from './internal/utils';

/** The moves of one line, from its first move to its last, as nodes of the move tree. */
type TNodePath = ChildNode<PgnNodeData>[];

/** A move still to walk, with what the walk knows before it. */
interface IWalkFrame {
  node: ChildNode<PgnNodeData>;
  /** The frame of the move before. Null for a first move. */
  parent: IWalkFrame | null;
  /** The position before the node's move. */
  position: Position;
  /** The line key of the moves before the node's move. */
  key: TLineKeyState;
}

/** Reads a saved chapter's PGN into its move tree. Throws on a PGN that is not one game. */
const readGame = (pgn: string): Game<PgnNodeData> => {
  const games = buildGames(normalizePgn(pgn), emptyHeaders);
  if (games.length !== 1) throw new Error(`Expected one game, found ${games.length}.`);
  return games[0]!;
};

/** Lists the nodes from the first move down to a frame's move. */
const toNodePath = (frame: IWalkFrame): TNodePath => {
  const path: TNodePath = [];

  for (let current: IWalkFrame | null = frame; current; current = current.parent) {
    path.push(current.node);
  }

  return path.reverse();
};

/**
 * Finds every line of the tree that ends in a leaf and has this line key. The same line written
 * twice in one PGN gives two paths. Keys are computed as the drill extraction computes them.
 */
const findLinePaths = (game: Game<PgnNodeData>, lineKey: string): TNodePath[] => {
  const start = createStartPosition(game.headers);
  if (!start) throw new Error('The [FEN] header is not a valid position.');

  const startKey = startLineKey(makeFen(start.toSetup()));
  const paths: TNodePath[] = [];
  const stack: IWalkFrame[] = game.moves.children.map((node) => {
    return { node, parent: null, position: start, key: startKey };
  });

  let frame: IWalkFrame | undefined;

  while ((frame = stack.pop())) {
    const move = parseSan(frame.position, frame.node.data.san);
    if (!move) throw new Error(`The move ${frame.node.data.san} is not legal.`);

    const position = frame.position.clone();
    const key = extendLineKey(frame.key, formatUci(position, move), frame.parent === null);
    position.play(move);

    const walked: IWalkFrame = { ...frame, key };

    if (frame.node.children.length === 0) {
      if (finishLineKey(key) === lineKey) paths.push(toNodePath(walked));
      continue;
    }

    for (const node of frame.node.children) {
      stack.push({ node, parent: walked, position, key });
    }
  }

  return paths;
};

/**
 * Cuts a line out of the tree. Walks up from its last move while each move leads only to this
 * line, then removes that branch, so the moves other lines share stay. When the branch was a main
 * continuation, its first variation takes its place.
 */
const pruneLine = (root: Node<PgnNodeData>, path: TNodePath) => {
  let index = path.length - 1;

  while (index > 0 && path[index - 1]!.children.length === 1) index--;

  const parent = index === 0 ? root : path[index - 1]!;
  const position = parent.children.indexOf(path[index]!);
  // Already gone with an earlier copy of the same line.
  if (position >= 0) parent.children.splice(position, 1);
};

/** Cuts every line with this key out of the tree, each copy of it. */
const pruneLines = (game: Game<PgnNodeData>, lineKey: string) => {
  for (const path of findLinePaths(game, lineKey)) {
    pruneLine(game.moves, path);
  }
};

/** Lists the line keys of the tree's drills. Throws on a tree that doesn't give drills. */
const listDrillKeys = (game: Game<PgnNodeData>) => {
  const result = extractDrills(game);
  if (!result.ok) throw new Error(result.error.message);
  return result.drills.map((drill) => drill.key);
};

/**
 * Removes one drill's line from a chapter's PGN and writes the PGN again. Moves the line shares
 * with other drills stay, and so do headers, comments, NAGs and shapes. The rewrite normalizes the
 * PGN's formatting, such as line breaks and move numbers.
 *
 * A move repeated as its own variation, as in "1.e4 (1.e4) e5", ends a line that is no drill,
 * since a longer line goes on from it. When the cut leaves such a line on its own, it would
 * become a new drill, so it is cut too. Deleting a drill never adds one.
 *
 * Throws when no line has the key, or when it is the only line left, since a chapter needs one.
 */
export const removeDrill = (pgn: string, lineKey: string): string => {
  const game = readGame(pgn);

  if (findLinePaths(game, lineKey).length === 0) {
    throw new Error(`No line has the key ${lineKey}.`);
  }

  const keptKeys = new Set(listDrillKeys(game).filter((key) => key !== lineKey));
  pruneLines(game, lineKey);

  // Each pass cuts the lines the last cut left on their own. Every pass removes moves, so the
  // passes end, at the latest when the tree is empty.
  while (game.moves.children.length > 0) {
    const surfaced = listDrillKeys(game).filter((key) => !keptKeys.has(key));
    if (surfaced.length === 0) break;

    for (const key of surfaced) {
      pruneLines(game, key);
    }
  }

  if (game.moves.children.length === 0) {
    throw new Error('The last line of a chapter cannot be removed.');
  }

  return makePgn(game);
};

/**
 * Writes one drill as a PGN of its own: the chapter's headers, then that one line with its
 * comments, NAGs and shapes. Throws when no line has the key.
 */
export const exportDrill = (pgn: string, lineKey: string): string => {
  const game = readGame(pgn);
  const path = findLinePaths(game, lineKey)[0];
  if (!path) throw new Error(`No line has the key ${lineKey}.`);

  const moves = new Node<PgnNodeData>();
  let parent: Node<PgnNodeData> = moves;

  for (const node of path) {
    const child = new ChildNode<PgnNodeData>({ ...node.data });
    parent.children.push(child);
    parent = child;
  }

  return makePgn({ headers: game.headers, comments: game.comments, moves });
};
