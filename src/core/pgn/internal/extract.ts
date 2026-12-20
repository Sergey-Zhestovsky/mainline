import { Chess, type Position } from 'chessops/chess';
import { makeFen, parseFen } from 'chessops/fen';
import type { ChildNode, Game, PgnNodeData } from 'chessops/pgn';
import { makeSanAndPlay, parseSan } from 'chessops/san';
import { isNormal } from 'chessops/types';

import { convertColorToSide, formatUci } from '@/core/chess/chess';

import { EPgnErrorCode, type IDrill, type IPgnError, type IPly, type TPgnResult } from '../types';
import { cleanNags, readComment } from './annotations';
import { extendLineKey, finishLineKey, startLineKey, type TLineKeyState } from './line-key';

/**
 * The moves played so far, by UCI. A move written twice from one position ("1.e4 (1.e4) e5")
 * reaches the same trie node, which is how repeated lines are found.
 */
interface ITrieNode {
  next: Map<string, ITrieNode>;
  /** A drill already ends here. */
  ended: boolean;
}

/** A move still to walk, with the state reached before it. */
interface IFrame {
  node: ChildNode<PgnNodeData>;
  /** The position before the node's move. */
  position: Position;
  /** The number of plies before the node's move. */
  depth: number;
  /** The line key of the plies before the node's move. */
  key: TLineKeyState;
  /** The trie node of the plies before the node's move. */
  trie: ITrieNode;
}

const INVALID_FEN: IPgnError = {
  code: EPgnErrorCode.InvalidFen,
  message: 'The [FEN] header is not a valid position.',
};

/**
 * The start position: the [FEN] header whenever it is there, unless [SetUp "0"] turns it off;
 * otherwise the standard position. Null when the FEN is not a valid position.
 */
const createStartPosition = (headers: Map<string, string>): Position | null => {
  const fen = headers.get('FEN')?.trim();
  if (!fen || headers.get('SetUp')?.trim() === '0') return Chess.default();

  const setup = parseFen(fen);
  if (setup.isErr) return null;

  const position = Chess.fromSetup(setup.value);
  return position.isOk ? position.value : null;
};

/** A move as written, with its move number: "14.Nf3" for White, "14...Nf6" for Black. */
const formatMoveLabel = (position: Position, san: string) => {
  return `${position.fullmoves}${position.turn === 'white' ? '.' : '...'}${san}`;
};

/**
 * Reads the chapter name the headers suggest: [Opening], else [Event]. A "?" or an empty value,
 * which PGN tools write for an unknown one, counts as missing.
 */
const readSuggestedName = (headers: Map<string, string>) => {
  for (const header of ['Opening', 'Event']) {
    const value = headers.get(header)?.trim();
    if (value && value !== '?') return value;
  }

  return null;
};

const createTrieNode = (): ITrieNode => ({ next: new Map(), ended: false });

/**
 * Turns the move tree into one drill per leaf, replaying every move to check it is legal. The walk
 * is depth-first, main continuation before the variations in the order written.
 */
export const extractDrills = (game: Game<PgnNodeData>): TPgnResult => {
  const start = createStartPosition(game.headers);
  if (!start) return { ok: false, error: INVALID_FEN };

  /** Full FEN of the start position, written into every drill. */
  const startFen = makeFen(start.toSetup());
  /** Drills found so far, in walk order. */
  const drills: IDrill[] = [];
  /** Trie node where each drill ends, by drill index; finds lines that another line extends. */
  const drillEnds: ITrieNode[] = [];
  /** Plies from the start to the move being walked; cut back to the frame's depth at each step. */
  const path: IPly[] = [];
  /** Moves still to walk; the top is visited next. */
  const stack: IFrame[] = [];

  /**
   * Queues the moves that follow one position, so the walk visits each of them next. Every child
   * gets the state reached so far: the position, the number of plies, the line key and the trie
   * node. Children are pushed in reverse, so the main continuation comes off the stack first and
   * the variations follow in the order written.
   */
  const pushChildren = (parent: Omit<IFrame, 'node'>, children: ChildNode<PgnNodeData>[]) => {
    for (let index = children.length - 1; index >= 0; index--) {
      const position = index === 0 ? parent.position : parent.position.clone();
      stack.push({ ...parent, node: children[index]!, position });
    }
  };

  pushChildren(
    { position: start, depth: 0, key: startLineKey(startFen), trie: createTrieNode() },
    game.moves.children,
  );

  let frame: IFrame | undefined;

  while ((frame = stack.pop())) {
    const move = parseSan(frame.position, frame.node.data.san);

    if (!move || !isNormal(move) || !frame.position.isLegal(move)) {
      const label = formatMoveLabel(frame.position, frame.node.data.san);
      const lineNumber = drills.length + 1;
      return {
        ok: false,
        error: {
          code: EPgnErrorCode.IllegalMove,
          message: `Line ${lineNumber}: ${label} is not legal in this position.`,
          lineNumber,
          move: label,
        },
      };
    }

    const uci = formatUci(frame.position, move);
    const color = convertColorToSide(frame.position.turn);
    const san = makeSanAndPlay(frame.position, move);
    const { comment, shapes } = readComment(frame.node.data.comments);
    const key = extendLineKey(frame.key, uci, frame.depth === 0);

    let trie = frame.trie.next.get(uci);

    if (!trie) {
      trie = createTrieNode();
      frame.trie.next.set(uci, trie);
    }

    path.length = frame.depth;
    path.push({ san, uci, color, nags: cleanNags(frame.node.data.nags), comment, shapes });

    if (frame.node.children.length) {
      pushChildren(
        { position: frame.position, depth: frame.depth + 1, key, trie },
        frame.node.children,
      );
    } else if (!trie.ended) {
      trie.ended = true;
      drills.push({ key: finishLineKey(key), startFen, plies: path.slice() });
      drillEnds.push(trie);
    }
  }

  // A line that is only the start of another line came from a move repeated as its own variation.
  return {
    ok: true,
    drills: drills.filter((_, index) => drillEnds[index]!.next.size === 0),
    name: readSuggestedName(game.headers),
  };
};
