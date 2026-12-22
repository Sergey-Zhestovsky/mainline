import type { Role, SquareName } from 'chessops/types';

import type { ESide } from '@/core/chess/types';
import type { IDrill, IPly } from '@/core/pgn/types';

/** The side a chapter is trained from. A Both chapter can be trained from either side. */
export enum ETargetSide {
  White = 'white',
  Black = 'black',
  Both = 'both',
}

export enum ESessionOrder {
  /** Tasks are played in list order. */
  Sequence = 'sequence',
  /** Tasks are shuffled once at start. The moves played may match any undone task. */
  Shuffle = 'shuffle',
}

export enum ESessionType {
  /** Drills are played from memory. Learn can still be started on one drill. */
  Train = 'train',
  /** Every drill is learned first: shown move by move, then practiced. */
  Learn = 'learn',
}

/** A chapter, with its drills already parsed from its PGN, as a session starts from it. */
export interface ISessionChapter {
  id: string;
  name: string;
  side: ETargetSide;
  drills: IDrill[];
}

export interface ISessionStartInput {
  type: ESessionType;
  chapters: ISessionChapter[];
  /** The side a Both chapter is trained from. Both gives two tasks per drill. */
  sidePick: ETargetSide;
  order: ESessionOrder;
}

/** A drill as the session saw it at start, so later edits to the chapter don't change it. */
export interface ISessionDrill extends IDrill {
  /** Index in `ISession.drills`. The same line can be in two chapters, so `key` can't be it. */
  readonly id: number;
  readonly chapterId: string;
  readonly chapterName: string;
}

/** One drill to play from one side. The session ends when every task is done. */
export interface ITask {
  /** Index in `ISession.tasks`. */
  id: number;
  /**
   * Shared, not copied. Both tasks of a drill trained as Both hold the same one. Storage keeps its
   * id instead.
   */
  drill: ISessionDrill;
  side: ESide;
  done: boolean;
}

export enum EAttemptPhase {
  /** The board waits for the user's move. */
  UserToMove = 'userToMove',
  /**
   * The app plays its reply after the reply delay. Also the first phase when the app's side
   * moves first.
   */
  AppToMove = 'appToMove',
  /** The user's move matched no candidate. Retry or a board click undoes it. */
  Wrong = 'wrong',
  /** A candidate's line was played to its end. */
  Complete = 'complete',
}

/** How much a hint gives away. Each click on Hint goes one level further. */
export enum EHintLevel {
  /** The piece to move is highlighted. */
  Piece = 'piece',
  /** The full move shows as an arrow. */
  Arrow = 'arrow',
}

/** A hint on the user's next move. */
export interface IHint {
  level: EHintLevel;
  /** The move hinted, in UCI. */
  uci: string;
}

export enum ELearnStep {
  /** Every user move is shown in advance as an arrow. */
  Learning = 'learning',
  /** The drill is played from memory, until it is completed `LEARN_PRACTICE_RUNS` times. */
  Practice = 'practice',
}

/** Where learning a drill stands. Each run through the drill is an attempt of its own. */
export interface ILearnProgress {
  step: ELearnStep;
  /** Practice runs played to the end, mistakes and hints included. */
  completedRuns: number;
}

/** One run through a drill, from its start position to its last move. */
export interface IAttempt {
  /** The side the user plays. */
  side: ESide;
  /** The position every candidate starts from. Shuffle only groups tasks that share it. */
  startFen: string;
  /** Ids of the tasks still matching the moves played, sorted by id. */
  candidateTasks: number[];
  /** The task whose line ended, in the Complete phase. Null otherwise. */
  completedTask: number | null;
  /** UCI moves played so far from the start position, both sides. */
  played: string[];
  /** What the board shows for the attempt. */
  phase: EAttemptPhase;
  /** The UCI of the wrong move, in the Wrong phase. Null otherwise. */
  wrongMove: string | null;
  /**
   * The hint on the user's next move. Null until Hint is clicked. A move played clears it. A wrong
   * move keeps it, hidden until Retry.
   */
  hint: IHint | null;
  /** Set while a drill is being learned. Null in a normal drill. */
  learn: ILearnProgress | null;
}

export interface ISession {
  type: ESessionType;
  order: ESessionOrder;
  drills: ISessionDrill[];
  /** The play order in sequence mode. */
  tasks: ITask[];
  /** Null once every task is done. */
  currentAttempt: IAttempt | null;
}

/** What the user or the reply timer asks of the current attempt. */
export type TAttemptAction =
  /** The user played a move on the board. */
  | { type: 'userMove'; uci: string }
  /** The reply delay ran out. */
  | { type: 'reply' }
  /** Undo a wrong move. */
  | { type: 'retry' }
  /** Show more of the user's next move. */
  | { type: 'hint' };

/** What the user asks of the session: the attempt's actions, plus what to play after it. */
export type TSessionAction =
  | TAttemptAction
  /** Play the completed task again. */
  | { type: 'retryDrill' }
  /** Learn the drill being played. Allowed in a training session once one line is left. */
  | { type: 'learn' }
  /** Start the next run of a drill being learned. */
  | { type: 'continueLearning' }
  /** Go back to the learning step from practice, with the count at zero. */
  | { type: 'showAgain' }
  /** Leave a drill being practiced, its task counted as done, and go on to the next one. */
  | { type: 'skip' }
  /** Go on to the next undone task. */
  | { type: 'nextDrill' };

/**
 * An attempt action as the engine applies it. A reply carries a number from [0, 1) that picks
 * the candidate whose move the app plays, so the engine itself stays deterministic.
 */
export type TAttemptEvent =
  Exclude<TAttemptAction, { type: 'reply' }> | { type: 'reply'; random: number };

/**
 * A session action as the engine applies it. Next drill and Skip carry a number from [0, 1) that
 * picks the next task in shuffle mode.
 */
export type TSessionEvent =
  | TAttemptEvent
  | Exclude<TSessionAction, TAttemptAction | { type: 'nextDrill' | 'skip' }>
  | { type: 'nextDrill' | 'skip'; random: number };

/** The plies of each candidate task's drill, by task id. An attempt checks moves against them. */
export type TCandidateLines = ReadonlyMap<number, readonly IPly[]>;

/** What a move does, as far as its sound goes. */
export enum EMoveKind {
  Quiet = 'quiet',
  Capture = 'capture',
  Castle = 'castle',
  /** Gives check. It wins over capture and castling. */
  Check = 'check',
}

/** The last move on the board: who played it and what it did. */
export interface ILastMove {
  side: ESide;
  kind: EMoveKind;
}

export enum EMoveResult {
  Correct = 'correct',
  Wrong = 'wrong',
}

/** What the board shows for an attempt. */
export interface IBoardView {
  fen: string;
  /** The user's side is at the bottom. */
  orientation: ESide;
  /** The side whose pieces may move. Null locks the board. */
  movable: ESide | null;
  /** Where each piece may go. Empty when the board is locked. */
  destinations: Map<SquareName, SquareName[]>;
  lastMove: [SquareName, SquareName] | null;
  /** How the last move went, when the user played it. */
  result: EMoveResult | null;
  /** The side in check. */
  check: ESide | null;
  /** The hint on the user's next move, while the user is to move. */
  hint: IHintView | null;
}

/** What a hint shows: the piece's square, or the whole move, and the words for them. */
export interface IHintView {
  level: EHintLevel;
  /** The square of the piece to move. Castling moves the king. */
  from: SquareName;
  /** Where the piece goes. For castling, the king's square. */
  to: SquareName;
  /** The piece's name, such as "knight", for "Move the knight". */
  piece: Role;
  /** The move as written in the move list, such as "Nf3" or "O-O", for "Play Nf3". */
  san: string;
}

/** Where the session stands, for a line such as "Drill 3 of 12". */
export interface ISessionProgress {
  /** The task being played, counted from 1. */
  drillNumber: number;
  /** The number of tasks in the session. */
  drillCount: number;
  /** The candidate tasks still matching the moves played. */
  lineCount: number;
  /** The chapter, when every candidate comes from the same one. */
  chapterName: string | null;
  /** The side the user plays. */
  side: ESide;
  /** The number of the move being played, as in the move list. The last one once complete. */
  moveNumber: number;
  /** The number of the last move of the shortest candidate line. */
  minMoveCount: number;
  /** The number of the last move of the longest candidate line. Equals the minimum for one line. */
  maxMoveCount: number;
}

/** One move with its number, for text such as "6...e5". */
export interface IMoveView {
  /** The side that played the move. */
  side: ESide;
  /** The move's number, as in the move list. */
  moveNumber: number;
  /** The move as written in the move list, such as "Be3". */
  san: string;
}

/** The author's comment on a move, with the move it belongs to, for a line such as "White · 6.Be3". */
export interface IMoveComment extends IMoveView {
  /** The comment itself. */
  text: string;
}
