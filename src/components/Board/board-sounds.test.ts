import { describe, expect, it } from 'vitest';

import { parsePgn } from '@/core/pgn/pgn';
import { reduceSession, startSession } from '@/core/training/session';
import {
  ESessionOrder,
  ESessionType,
  ETargetSide,
  type ISession,
  type TSessionEvent,
} from '@/core/training/types';
import { ESound } from '@/utils/sounds';

import { pickBoardSounds } from './board-sounds';

/** Starts a session on the drills of one PGN, from one side. */
const startDrills = (pgn: string, side: ETargetSide) => {
  const parsed = parsePgn(pgn);
  if (!parsed.ok) throw new Error(parsed.error.message);

  const chapter = { id: 'chapter', name: 'Chapter', side, drills: parsed.drills };
  return startSession(
    {
      type: ESessionType.Train,
      chapters: [chapter],
      sidePick: side,
      order: ESessionOrder.Sequence,
    },
    () => 0,
  );
};

const move = (uci: string): TSessionEvent => ({ type: 'userMove', uci });
const reply: TSessionEvent = { type: 'reply', random: 0 };

/** Plays one event and picks the sounds of the change it made to the attempt. */
const soundsOf = (session: ISession, event: TSessionEvent) => {
  const next = reduceSession(session, event);
  return { next, sounds: pickBoardSounds(session.currentAttempt!, next.currentAttempt!) };
};

/** Plays events one after another. */
const play = (session: ISession, ...events: TSessionEvent[]) => {
  return events.reduce(reduceSession, session);
};

const LINE = '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# *';

describe('board-sounds', () => {
  describe('pickBoardSounds', () => {
    it("follows the user's move with the correct sound, and plays the app's move alone", () => {
      const start = startDrills(LINE, ETargetSide.White);
      const afterE4 = soundsOf(start, move('e2e4'));
      expect(afterE4.sounds).toEqual([ESound.MoveSelf, ESound.MoveCorrect]);
      expect(soundsOf(afterE4.next, reply).sounds).toEqual([ESound.MoveOpponent]);
    });

    it("plays the user's sound for Black's moves when the user plays Black", () => {
      const start = startDrills('1. e4 e5 *', ETargetSide.Black);
      const afterE4 = soundsOf(start, reply);
      expect(afterE4.sounds).toEqual([ESound.MoveOpponent]);
      expect(soundsOf(afterE4.next, move('e7e5')).sounds).toEqual([
        ESound.MoveSelf,
        ESound.DrillDone,
      ]);
    });

    it('follows a move not in the line with the incorrect sound, and plays nothing on retry', () => {
      const start = startDrills(LINE, ETargetSide.White);
      const wrong = soundsOf(start, move('d2d4'));
      expect(wrong.sounds).toEqual([ESound.MoveSelf, ESound.MoveIncorrect]);
      expect(soundsOf(wrong.next, { type: 'retry' }).sounds).toEqual([]);
    });

    it('follows the move that ends the drill with the drill-done sound', () => {
      const beforeMate = play(
        startDrills(LINE, ETargetSide.White),
        ...['e2e4', 'd1h5', 'f1c4'].flatMap((uci) => [move(uci), reply]),
      );
      expect(soundsOf(beforeMate, move('h5f7')).sounds).toEqual([ESound.Check, ESound.DrillDone]);
    });

    it('plays the capture sound for a wrong capture', () => {
      const afterE5 = play(startDrills(LINE, ETargetSide.White), move('e2e4'), reply);
      const beforeWrong = play(afterE5, move('d1h5'), reply);
      expect(soundsOf(beforeWrong, move('h5h7')).sounds).toEqual([
        ESound.Capture,
        ESound.MoveIncorrect,
      ]);
    });

    it('plays nothing for a hint', () => {
      const start = startDrills(LINE, ETargetSide.White);
      expect(soundsOf(start, { type: 'hint' }).sounds).toEqual([]);
    });

    it('plays nothing when the next drill starts', () => {
      const done = play(
        startDrills('1. e4 e5 (1... c5) *', ETargetSide.White),
        move('e2e4'),
        reply,
      );
      const next = reduceSession(done, { type: 'nextDrill', random: 0 });
      expect(pickBoardSounds(done.currentAttempt!, next.currentAttempt!)).toEqual([]);
    });
  });
});
