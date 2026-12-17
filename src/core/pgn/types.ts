export enum ESide {
  White = 'white',
  Black = 'black',
}

// Color letters in [%cal]/[%csl]: G, R, Y, B.
export enum EShapeColor {
  Green = 'green',
  Red = 'red',
  Yellow = 'yellow',
  Blue = 'blue',
}

export interface IShape {
  from: string; // "e2"
  to: string | null; // set for an arrow, null for a square highlight
  color: EShapeColor;
}

export interface IPly {
  san: string; // "Nf3", shown in the move list
  uci: string; // "g1f3", what a board move is compared with
  color: ESide; // side that plays this move
  nags: number[]; // !, ?, !?, ?!, $n, all stored as NAG numbers
  comment: string | null; // comment after the move with [%...] commands removed; null if none
  shapes: IShape[]; // arrows and square highlights
}

// One root-to-leaf path through a chapter's move tree.
export interface IDrill {
  key: string; // line key, see internal/line-key.ts
  startFen: string; // standard start, or the [FEN] header
  plies: IPly[];
}

export enum EPgnErrorCode {
  Syntax = 'syntax',
  MultipleGames = 'multipleGames',
  NoMoves = 'noMoves',
  InvalidFen = 'invalidFen',
  IllegalMove = 'illegalMove',
}

export interface IPgnError {
  code: EPgnErrorCode;
  message: string; // ready to show to the user
  line?: number; // syntax: text line, from 1
  column?: number; // syntax: column, from 1
  gameCount?: number; // multiple games
  lineNumber?: number; // illegal move: which drill line, from 1, in walk order
  move?: string; // illegal move as written, with its move number: "14...Nf6"
}

export type TPgnResult = { ok: true; drills: IDrill[] } | { ok: false; error: IPgnError };

export interface IPgnWorkerRequest {
  id: number;
  pgn: string;
}

export interface IPgnWorkerResponse {
  id: number;
  result: TPgnResult;
}
