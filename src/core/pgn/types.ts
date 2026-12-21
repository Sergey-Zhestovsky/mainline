export enum ESide {
  White = 'white',
  Black = 'black',
}

/** The colors of [%cal] and [%csl] shapes, written there as G, R, Y and B. */
export enum EShapeColor {
  Green = 'green',
  Red = 'red',
  Yellow = 'yellow',
  Blue = 'blue',
}

/** An arrow or a square highlight from a move's comment. */
export interface IShape {
  /** The square it starts on, such as "e2". */
  readonly from: string;
  /** The square an arrow points to. Null for a square highlight. */
  readonly to: string | null;
  readonly color: EShapeColor;
}

/** A position to show as a small picture, such as the end of a line. */
export interface IBoardPreview {
  /** Where the pieces stand: the first field of a FEN, such as "rnbqkbnr/pppppppp/8/…". */
  fen: string;
  /** The squares the last move went from and to, such as ["g1", "f3"]. Null before any move. */
  lastMove: [string, string] | null;
}

/** One move of a drill, with its annotations. */
export interface IPly {
  /** The move as written in the move list, such as "Nf3". */
  readonly san: string;
  /** The move a board move is compared with, such as "g1f3". */
  readonly uci: string;
  /** The side that plays this move. */
  readonly color: ESide;
  /** Its annotations (!, ?, !?, ?!, $n), all stored as NAG numbers. */
  readonly nags: readonly number[];
  /** The comment after the move, with its [%...] commands removed. Null if there is none. */
  readonly comment: string | null;
  /** The arrows and square highlights from its comment. */
  readonly shapes: readonly IShape[];
}

/**
 * One root-to-leaf path through a chapter's move tree. Immutable, since a training session shares
 * one drill between its tasks.
 */
export interface IDrill {
  /** The line key. See internal/line-key.ts. */
  readonly key: string;
  /** The standard start position, or the [FEN] header. */
  readonly startFen: string;
  readonly plies: readonly IPly[];
}

export enum EPgnErrorCode {
  Syntax = 'syntax',
  MultipleGames = 'multipleGames',
  NoMoves = 'noMoves',
  InvalidFen = 'invalidFen',
  IllegalMove = 'illegalMove',
}

/** The first error found in a PGN. */
export interface IPgnError {
  code: EPgnErrorCode;
  /** Ready to show to the user. */
  message: string;
  /** The line of a syntax error, counted from 1. */
  line?: number;
  /** The column of a syntax error, counted from 1. */
  column?: number;
  /** How many games the PGN holds, when it holds more than one. */
  gameCount?: number;
  /** The drill line with the illegal move, counted from 1 in walk order. */
  lineNumber?: number;
  /** The illegal move as written, with its move number, such as "14...Nf6". */
  move?: string;
}

/** A PGN read without errors. */
export interface IPgnContent {
  ok: true;
  drills: IDrill[];
  /** The chapter name the headers suggest: [Opening], else [Event]. Null if neither is set. */
  name: string | null;
}

export type TPgnResult = IPgnContent | { ok: false; error: IPgnError };

export interface IPgnWorkerRequest {
  id: number;
  pgn: string;
}

export interface IPgnWorkerResponse {
  id: number;
  result: TPgnResult;
}

/** What the worker posts once, as soon as it has loaded, before any answer. */
export interface IPgnWorkerReady {
  ready: true;
}

/** Any message the worker posts. */
export type TPgnWorkerMessage = IPgnWorkerReady | IPgnWorkerResponse;
