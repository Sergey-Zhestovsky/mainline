import type { ESide, IDrill } from '@/core/pgn/types';

export enum EAttemptPhase {
  UserToMove = 'userToMove', // the board waits for the user's move
  AppToMove = 'appToMove', // the app plays its reply after the reply delay
  Wrong = 'wrong', // the user's move was not in the drill; Retry or a board click undoes it
  Complete = 'complete', // the drill was played to its end
}

// One run through one drill, from its start position to its last move.
export interface IAttempt {
  drill: IDrill;
  side: ESide; // the side the user plays
  played: string[]; // UCI moves played so far from the start position
  phase: EAttemptPhase;
  wrongMove: string | null; // UCI of the wrong move, set in the Wrong phase
}

export type TAttemptEvent =
  | { type: 'userMove'; uci: string } // the user played a move on the board
  | { type: 'reply' } // the reply delay ran out
  | { type: 'retry' } // undo a wrong move
  | { type: 'restart' }; // play the drill again from its start
