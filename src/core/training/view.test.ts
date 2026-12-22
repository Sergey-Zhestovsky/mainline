import { describe, expect, it } from 'vitest';

import { ESide } from '@/core/chess/types';
import { parsePgn } from '@/core/pgn/pgn';
import type { IDrill } from '@/core/pgn/types';

import { reduceSession, startSession } from './session';
import {
  EAttemptPhase,
  EHintLevel,
  EMoveKind,
  EMoveResult,
  ESessionOrder,
  ESessionType,
  ETargetSide,
  type ISession,
  type TSessionEvent,
} from './types';
import {
  buildBoardView,
  buildHintView,
  buildLastMoveView,
  buildSessionProgress,
  describeLastMove,
  findMoveComments,
  isPromotionMove,
  parseBoardMove,
} from './view';

const parseDrills = (pgn: string): IDrill[] => {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return result.drills;
};

/** Starts a session on the drills of one PGN, from one side. By default it trains in order. */
const startDrills = (
  pgn: string,
  side: ETargetSide,
  order = ESessionOrder.Sequence,
  type = ESessionType.Train,
) => {
  const chapter = { id: 'chapter', name: 'Italian', side, drills: parseDrills(pgn) };
  return startSession({ type: type, chapters: [chapter], sidePick: side, order }, () => 0.999);
};

const ITALIAN = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O Nf6 5. d3 d6 *';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const AFTER_D4 = 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1';
/** White underpromotes to a knight. */
const PROMOTION = '[FEN "4k3/P7/8/8/8/8/8/4K3 w - - 0 1"]\n\n1. a8=N *';

const play = (session: ISession, ...events: TSessionEvent[]) => {
  return events.reduce(reduceSession, session);
};

const move = (uci: string): TSessionEvent => ({ type: 'userMove', uci });
const reply = (random = 0): TSessionEvent => ({ type: 'reply', random });

/** Plays the Italian as White, up to White's 4th move. */
const beforeCastling = () => {
  return play(
    startDrills(ITALIAN, ETargetSide.White),
    ...['e2e4', 'g1f3', 'f1c4'].flatMap((uci) => [move(uci), reply()]),
  );
};

/** Builds the board view of a session's current attempt. */
const viewOf = (session: ISession) => buildBoardView(session.currentAttempt!);

/** Parses a board move against a session's current attempt. */
const parseMove = (session: ISession, from: string, to: string) => {
  return parseBoardMove(session.currentAttempt!, from, to);
};

describe('board view', () => {
  describe('buildBoardView', () => {
    it('shows the start, with the user side movable and its legal moves', () => {
      const view = viewOf(startDrills(ITALIAN, ETargetSide.White));

      expect(view.fen).toBe(START);
      expect(view.orientation).toBe(ESide.White);
      expect(view.movable).toBe(ESide.White);
      expect(view.destinations.get('e2')).toEqual(['e3', 'e4']);
      expect(view.destinations.get('e7')).toBeUndefined();
      expect(view.lastMove).toBeNull();
      expect(view.result).toBeNull();
    });

    it('turns the board for Black and locks it while the app moves', () => {
      const view = viewOf(startDrills(ITALIAN, ETargetSide.Black));

      expect(view.orientation).toBe(ESide.Black);
      expect(view.movable).toBeNull();
      expect(view.destinations.size).toBe(0);
    });

    it('marks a correct user move and locks the board until the reply', () => {
      const view = viewOf(play(startDrills(ITALIAN, ETargetSide.White), move('e2e4')));

      expect(view.fen).toBe(AFTER_E4);
      expect(view.lastMove).toEqual(['e2', 'e4']);
      expect(view.result).toBe(EMoveResult.Correct);
      expect(view.movable).toBeNull();
    });

    it('shows the app reply without a result', () => {
      const view = viewOf(play(startDrills(ITALIAN, ETargetSide.White), move('e2e4'), reply()));

      expect(view.lastMove).toEqual(['e7', 'e5']);
      expect(view.result).toBeNull();
      expect(view.movable).toBe(ESide.White);
    });

    it('keeps a wrong move on the board, marked, until it is undone', () => {
      const wrong = play(startDrills(ITALIAN, ETargetSide.White), move('d2d4'));
      const view = viewOf(wrong);

      expect(view.fen).toBe(AFTER_D4);
      expect(view.lastMove).toEqual(['d2', 'd4']);
      expect(view.result).toBe(EMoveResult.Wrong);
      expect(view.movable).toBeNull();

      const retried = viewOf(reduceSession(wrong, { type: 'retry' }));
      expect(retried.fen).toBe(START);
      expect(retried.result).toBeNull();
    });

    it('locks the board at the end, marking the last move only when the user played it', () => {
      const done = play(
        startDrills(ITALIAN, ETargetSide.Black),
        ...['e7e5', 'b8c6', 'f8c5', 'g8f6', 'd7d6'].flatMap((uci) => [reply(), move(uci)]),
      );
      const view = viewOf(done);

      expect(view.movable).toBeNull();
      expect(view.result).toBe(EMoveResult.Correct);
      expect(
        viewOf(play(beforeCastling(), move('e1g1'), reply(), move('d2d3'), reply())).result,
      ).toBeNull();
    });

    it('names the side in check', () => {
      const session = startDrills('1. e4 f5 2. Qh5+ *', ETargetSide.White);
      const view = viewOf(play(session, move('e2e4'), reply(), move('d1h5')));

      expect(view.check).toBe(ESide.Black);
    });

    it('shows no hint until Hint is clicked', () => {
      expect(viewOf(beforeCastling()).hint).toBeNull();
    });

    it('names the piece of a hint, then gives its move', () => {
      const piece = play(beforeCastling(), { type: 'hint' });
      expect(viewOf(piece).hint).toEqual({
        level: EHintLevel.Piece,
        from: 'e1',
        to: 'g1',
        piece: 'king',
        san: 'O-O',
      });

      const arrow = play(piece, { type: 'hint' });
      expect(viewOf(arrow).hint).toMatchObject({ level: EHintLevel.Arrow, from: 'e1', to: 'g1' });
    });

    it('writes a capture in the hint as the move list does', () => {
      const session = startDrills('1. e4 d5 2. exd5 *', ETargetSide.White);
      const view = viewOf(play(session, move('e2e4'), reply(), { type: 'hint' }));

      expect(view.hint).toMatchObject({ piece: 'pawn', san: 'exd5' });
    });
  });

  describe('buildHintView', () => {
    it('gives the same hint as the board view', () => {
      const session = play(beforeCastling(), { type: 'hint' });
      expect(buildHintView(session.currentAttempt!)).toEqual(viewOf(session).hint);
    });

    it('gives null without a hint, and when the user isn’t to move', () => {
      expect(buildHintView(beforeCastling().currentAttempt!)).toBeNull();

      const wrong = play(beforeCastling(), { type: 'hint' }, move('d2d4'));
      expect(buildHintView(wrong.currentAttempt!)).toBeNull();
    });

    it('shows the hint again after Retry', () => {
      const wrong = play(beforeCastling(), { type: 'hint' }, move('d2d4'));
      const retried = play(wrong, { type: 'retry' });

      expect(buildHintView(retried.currentAttempt!)).toMatchObject({ from: 'e1', san: 'O-O' });
    });
  });

  describe('parseBoardMove', () => {
    it('writes a legal board move as UCI', () => {
      expect(parseMove(startDrills(ITALIAN, ETargetSide.White), 'e2', 'e4')).toBe('e2e4');
    });

    it('writes castling as the two-square king move, from either drop square', () => {
      expect(parseMove(beforeCastling(), 'e1', 'g1')).toBe('e1g1');
      expect(parseMove(beforeCastling(), 'e1', 'h1')).toBe('e1g1');
    });

    it('promotes a pawn reaching the last rank to the piece picked', () => {
      const session = startDrills(PROMOTION, ETargetSide.White);
      const attempt = session.currentAttempt!;

      expect(parseBoardMove(attempt, 'a7', 'a8', 'queen')).toBe('a7a8q');
      expect(parseBoardMove(attempt, 'a7', 'a8', 'knight')).toBe('a7a8n');
    });

    it('gives null for a promotion without a piece, and for a piece on another move', () => {
      const session = startDrills(PROMOTION, ETargetSide.White);
      const attempt = session.currentAttempt!;

      expect(parseMove(session, 'a7', 'a8')).toBeNull();
      expect(parseBoardMove(attempt, 'e1', 'e2', 'queen')).toBeNull();
    });

    it('gives null for an illegal move', () => {
      expect(parseMove(startDrills(ITALIAN, ETargetSide.White), 'e2', 'e5')).toBeNull();
    });

    it('completes a drill that underpromotes', () => {
      const session = startDrills(PROMOTION, ETargetSide.White);
      const uci = parseBoardMove(session.currentAttempt!, 'a7', 'a8', 'knight')!;

      expect(play(session, move(uci)).currentAttempt!.phase).toBe(EAttemptPhase.Complete);
    });
  });

  describe('isPromotionMove', () => {
    it('tells a pawn reaching the last rank from other moves', () => {
      const attempt = startDrills(PROMOTION, ETargetSide.White).currentAttempt!;

      expect(isPromotionMove(attempt, 'a7', 'a8')).toBe(true);
      expect(isPromotionMove(attempt, 'e1', 'e2')).toBe(false);
      expect(isPromotionMove(attempt, 'a7', 'b8')).toBe(false);
    });

    it('does not take castling for a promotion, from either drop square', () => {
      const attempt = beforeCastling().currentAttempt!;

      expect(isPromotionMove(attempt, 'e1', 'g1')).toBe(false);
      expect(isPromotionMove(attempt, 'e1', 'h1')).toBe(false);
      expect(parseBoardMove(attempt, 'e1', 'h1', 'queen')).toBeNull();
    });
  });

  describe('buildSessionProgress', () => {
    const TREE = '1. e4 e5 (1... c5) *';

    it('counts the task being played and the candidates, with their chapter', () => {
      const session = startDrills(TREE, ETargetSide.White, ESessionOrder.Shuffle);

      expect(buildSessionProgress(session)).toEqual({
        drillNumber: 1,
        drillCount: 2,
        lineCount: 2,
        chapterName: 'Italian',
        side: ESide.White,
        moveNumber: 1,
        minMoveCount: 1,
        maxMoveCount: 1,
      });
    });

    it('gives the move being played and the range of the candidates’ lengths', () => {
      const pgn = '1. e4 e5 2. Nf3 (2. Bc4 Nf6 3. d3) *';
      const session = startDrills(pgn, ETargetSide.White, ESessionOrder.Shuffle);
      expect(buildSessionProgress(session)).toMatchObject({
        moveNumber: 1,
        minMoveCount: 2,
        maxMoveCount: 3,
      });

      const afterE5 = play(session, move('e2e4'), reply());
      expect(buildSessionProgress(afterE5)?.moveNumber).toBe(2);

      const complete = play(afterE5, move('g1f3'));
      expect(buildSessionProgress(complete)).toMatchObject({
        moveNumber: 2,
        minMoveCount: 2,
        maxMoveCount: 2,
      });
    });

    it('numbers moves from the start position, also when Black moves first', () => {
      const pgn = `[FEN "${AFTER_E4.replace(/ 1$/, ' 7')}"]\n\n7... e5 8. Nf3 *`;
      const session = startDrills(pgn, ETargetSide.Black);

      expect(buildSessionProgress(session)).toMatchObject({
        side: ESide.Black,
        moveNumber: 7,
        minMoveCount: 8,
        maxMoveCount: 8,
      });
    });

    it('keeps the number of a completed task until the next one starts', () => {
      const complete = play(startDrills(TREE, ETargetSide.White), move('e2e4'), reply());
      expect(buildSessionProgress(complete)?.drillNumber).toBe(1);

      const next = reduceSession(complete, { type: 'nextDrill', random: 0 });
      expect(buildSessionProgress(next)?.drillNumber).toBe(2);
    });

    it('keeps the number of a task while it is retried', () => {
      const complete = play(startDrills(TREE, ETargetSide.White), move('e2e4'), reply());
      const retrying = reduceSession(complete, { type: 'retryDrill' });

      expect(buildSessionProgress(retrying)).toMatchObject({ drillNumber: 1, drillCount: 2 });
      expect(buildSessionProgress(play(retrying, move('e2e4'), reply()))?.drillNumber).toBe(1);
    });

    it('keeps the number of a drill being learned between its runs', () => {
      const session = startDrills(
        TREE,
        ETargetSide.White,
        ESessionOrder.Sequence,
        ESessionType.Learn,
      );
      const learned = play(session, move('e2e4'), reply());
      expect(buildSessionProgress(learned)?.drillNumber).toBe(1);

      const practice = reduceSession(learned, { type: 'continueLearning' });
      expect(buildSessionProgress(practice)?.drillNumber).toBe(1);
      expect(buildSessionProgress(play(practice, move('e2e4'), reply()))?.drillNumber).toBe(1);
    });

    it('leaves out the chapter when the candidates come from different ones', () => {
      const chapters = ['a', 'b'].map((id) => {
        return { id, name: id, side: ETargetSide.White, drills: parseDrills('1. e4 e5 *') };
      });
      const session = startSession(
        {
          type: ESessionType.Train,
          chapters,
          sidePick: ETargetSide.White,
          order: ESessionOrder.Shuffle,
        },
        () => 0.999,
      );

      expect(buildSessionProgress(session)).toMatchObject({ chapterName: null });
    });

    it('gives null once the session is over', () => {
      const complete = play(startDrills('1. e4 *', ETargetSide.White), move('e2e4'));
      const over = reduceSession(complete, { type: 'nextDrill', random: 0 });

      expect(over.currentAttempt).toBeNull();
      expect(buildSessionProgress(over)).toBeNull();
    });
  });

  describe('findMoveComments', () => {
    const COMMENTED = '1. e4 {White takes the center.} e5 {Black answers in kind.} 2. Nf3 *';

    /** Starts a session on several chapters that share one line, each with its own comments. */
    const startChapters = (...pgns: string[]) => {
      const chapters = pgns.map((pgn, index) => {
        return {
          id: `${index}`,
          name: `${index}`,
          side: ETargetSide.White,
          drills: parseDrills(pgn),
        };
      });
      return startSession(
        {
          type: ESessionType.Train,
          chapters,
          sidePick: ETargetSide.White,
          order: ESessionOrder.Shuffle,
        },
        () => 0.999,
      );
    };

    it('gives the comment on the app’s move just played, with that move', () => {
      const session = play(startDrills(COMMENTED, ETargetSide.White), move('e2e4'), reply());

      expect(findMoveComments(session)).toEqual([
        { side: ESide.Black, moveNumber: 1, san: 'e5', text: 'Black answers in kind.' },
      ]);
    });

    it('keeps it after a wrong move', () => {
      const session = play(startDrills(COMMENTED, ETargetSide.White), move('e2e4'), reply());
      expect(findMoveComments(play(session, move('d2d4')))[0]?.san).toBe('e5');
    });

    it('leaves out the comment on the user’s own move', () => {
      const session = play(startDrills(COMMENTED, ETargetSide.White), move('e2e4'));
      expect(findMoveComments(session)).toEqual([]);
    });

    it('gives none before any move and on a move without a comment', () => {
      expect(findMoveComments(startDrills(COMMENTED, ETargetSide.Black))).toEqual([]);
      expect(
        findMoveComments(play(startDrills(ITALIAN, ETargetSide.White), move('e2e4'), reply())),
      ).toEqual([]);
    });

    it('shows a comment only when every candidate has the same one', () => {
      const same = play(startChapters(COMMENTED, COMMENTED), move('e2e4'), reply());
      expect(findMoveComments(same)[0]?.text).toBe('Black answers in kind.');

      const other = '1. e4 e5 {The symmetrical reply.} 2. Nf3 *';
      const differ = play(startChapters(COMMENTED, other), move('e2e4'), reply());
      expect(differ.currentAttempt?.candidateTasks).toHaveLength(2);
      expect(findMoveComments(differ)).toEqual([]);

      const missing = play(startChapters(COMMENTED, '1. e4 e5 2. Nf3 *'), move('e2e4'), reply());
      expect(findMoveComments(missing)).toEqual([]);
    });

    it('shows the last two moves’ comments, from both sides, in the learning step', () => {
      const learning = startDrills(
        COMMENTED,
        ETargetSide.White,
        ESessionOrder.Sequence,
        ESessionType.Learn,
      );
      expect(findMoveComments(play(learning, move('e2e4'))).map((comment) => comment.text)).toEqual(
        ['White takes the center.'],
      );

      const afterReply = play(learning, move('e2e4'), reply());
      expect(findMoveComments(afterReply).map((comment) => comment.san)).toEqual(['e4', 'e5']);
    });
  });

  describe('buildLastMoveView', () => {
    /** Names the last move of a session's current attempt. */
    const lastMoveOf = (session: ISession) => buildLastMoveView(session.currentAttempt!);

    it('names nothing before the first move', () => {
      expect(lastMoveOf(startDrills(ITALIAN, ETargetSide.White))).toBeNull();
    });

    it('names the last move played, with its number and side', () => {
      const session = play(startDrills(ITALIAN, ETargetSide.White), move('e2e4'), reply());
      expect(lastMoveOf(session)).toEqual({ side: ESide.Black, moveNumber: 1, san: 'e5' });
    });

    it('names castling as the move list writes it', () => {
      const session = play(beforeCastling(), move('e1g1'));
      expect(lastMoveOf(session)).toEqual({ side: ESide.White, moveNumber: 4, san: 'O-O' });
    });

    it('names the wrong move while it is on the board', () => {
      const session = play(startDrills(ITALIAN, ETargetSide.White), move('d2d4'));
      expect(lastMoveOf(session)).toEqual({ side: ESide.White, moveNumber: 1, san: 'd4' });
    });
  });

  describe('describeLastMove', () => {
    /** Describes the last move on the board of a session's current attempt. */
    const describedLastMoveOf = (session: ISession) => describeLastMove(session.currentAttempt!);

    /** Starts a one-line drill as White and plays it up to its last move, then that move. */
    const playLine = (pgn: string, ucis: string[]) => {
      return play(
        startDrills(pgn, ETargetSide.White),
        ...ucis.flatMap((uci, i) => (i % 2 === 0 ? [move(uci)] : [reply()])),
      );
    };

    it('describes nothing before the first move', () => {
      expect(describedLastMoveOf(startDrills(ITALIAN, ETargetSide.White))).toBeNull();
    });

    it("tells the user's move from the app's", () => {
      const afterE4 = play(startDrills(ITALIAN, ETargetSide.White), move('e2e4'));
      expect(describedLastMoveOf(afterE4)).toEqual({ side: ESide.White, kind: EMoveKind.Quiet });
      expect(describedLastMoveOf(play(afterE4, reply()))).toEqual({
        side: ESide.Black,
        kind: EMoveKind.Quiet,
      });
    });

    it('describes castling, not as the king taking its rook', () => {
      const session = play(beforeCastling(), move('e1g1'));
      expect(describedLastMoveOf(session)?.kind).toBe(EMoveKind.Castle);
    });

    it('describes a capture', () => {
      const session = playLine('1. e4 d5 2. exd5 *', ['e2e4', 'd7d5', 'e4d5']);
      expect(describedLastMoveOf(session)?.kind).toBe(EMoveKind.Capture);
    });

    it('describes an en passant capture', () => {
      const session = playLine('1. e4 a6 2. e5 d5 3. exd6 *', [
        'e2e4',
        'a7a6',
        'e4e5',
        'd7d5',
        'e5d6',
      ]);
      expect(describedLastMoveOf(session)?.kind).toBe(EMoveKind.Capture);
    });

    it('describes a capture that gives check as a check', () => {
      const session = playLine('1. e4 e5 2. Qh5 Nc6 3. Qxf7+ *', [
        'e2e4',
        'e7e5',
        'd1h5',
        'b8c6',
        'h5f7',
      ]);
      expect(describedLastMoveOf(session)?.kind).toBe(EMoveKind.Check);
    });

    it('describes the wrong move while it is on the board', () => {
      const session = play(
        startDrills(ITALIAN, ETargetSide.White),
        move('e2e4'),
        reply(),
        move('d2d4'),
      );
      expect(describedLastMoveOf(session)).toEqual({ side: ESide.White, kind: EMoveKind.Quiet });
    });
  });
});
