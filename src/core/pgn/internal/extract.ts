import { castlingSide, Chess, type Position } from 'chessops/chess';
import { makeFen, parseFen } from 'chessops/fen';
import type { ChildNode, Game, PgnNodeData } from 'chessops/pgn';
import { makeSanAndPlay, parseSan } from 'chessops/san';
import { isNormal } from 'chessops/types';
import { kingCastlesTo, makeSquare, makeUci } from 'chessops/util';

import {
  EPgnErrorCode,
  ESide,
  type IDrill,
  type IPgnError,
  type IPly,
  type TPgnResult,
} from '../types';
import { cleanNags, readComment } from './annotations';
import { extendLineKey, finishLineKey, startLineKey, type TLineKeyState } from './line-key';

// The moves played so far, by UCI. A move written twice from one position ("1.e4 (1.e4) e5")
// reaches the same trie node, which is how repeated lines are found.
interface ITrieNode {
  next: Map<string, ITrieNode>;
  ended: boolean; // a drill already ends here
}

interface IFrame {
  node: ChildNode<PgnNodeData>;
  position: Position; // before node's move
  depth: number; // number of plies before node's move
  key: TLineKeyState; // line key of the plies before node's move
  trie: ITrieNode; // trie node of the plies before node's move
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

const createTrieNode = (): ITrieNode => ({ next: new Map(), ended: false });

/**
 * Turns the move tree into one drill per leaf, replaying every move to check it is legal. The walk
 * is depth-first, main continuation before the variations in the order written.
 */
export function extractDrills(game: Game<PgnNodeData>): TPgnResult {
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

    const castling = castlingSide(frame.position, move);
    const uci = castling
      ? makeSquare(move.from) + makeSquare(kingCastlesTo(frame.position.turn, castling))
      : makeUci(move);
    const color = frame.position.turn === 'white' ? ESide.White : ESide.Black;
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
  return { ok: true, drills: drills.filter((_, index) => drillEnds[index]!.next.size === 0) };
}
