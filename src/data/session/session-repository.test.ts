import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import 'fake-indexeddb/auto';

import { parsePgn } from '@/core/pgn/pgn';
import { startSession } from '@/core/training/session';
import {
  EAttemptPhase,
  ESessionOrder,
  ESessionType,
  ETargetSide,
  type ISession,
} from '@/core/training/types';

import { MainlineDatabase } from '../database';
import { ERepositoryErrorCode } from '../errors';
import { SessionRepository } from './session-repository';

const startTestSession = (): ISession => {
  const parsed = parsePgn('1. e4 e5 (1... c5 2. Nf3) 2. Nf3 Nc6 *');
  if (!parsed.ok) throw new Error(parsed.error.message);

  const chapter = { id: 'c1', name: 'Open games', side: ETargetSide.Both, drills: parsed.drills };
  const input = {
    type: ESessionType.Train,
    chapters: [chapter],
    sidePick: ETargetSide.Both,
    order: ESessionOrder.Shuffle,
  };

  return startSession(input, () => 0.5);
};

describe('SessionRepository', () => {
  let db: MainlineDatabase;
  let sessions: SessionRepository;

  beforeEach(() => {
    db = new MainlineDatabase(`test-${crypto.randomUUID()}`);
    sessions = new SessionRepository(db);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await db.delete();
  });

  describe('start and load', () => {
    it('give back the session that was started', async () => {
      const session = startTestSession();
      await sessions.start(session);

      expect(await sessions.load()).toEqual({ session, discarded: false });

      const row = await db.session.get('current');
      expect(row!.startedAt).toBe(row!.updatedAt);
    });

    it('store each drill once and each task with its drill id', async () => {
      const session = startTestSession();
      await sessions.start(session);

      expect(await db.sessionDrills.count()).toBe(session.drills.length);
      expect((await db.session.get('current'))!.tasks.map((task) => task.drill)).toEqual(
        session.tasks.map((task) => task.drill.id),
      );
    });

    it('give tasks of one drill the same drill object', async () => {
      await sessions.start(startTestSession());

      const { session } = await sessions.load();
      const tasksOfFirst = session!.tasks.filter((task) => task.drill.id === 0);

      expect(tasksOfFirst).toHaveLength(2);
      expect(tasksOfFirst[0]!.drill).toBe(tasksOfFirst[1]!.drill);
      expect(tasksOfFirst[0]!.drill).toBe(session!.drills[0]);
    });

    it('replace the saved session', async () => {
      const session = startTestSession();
      await sessions.start(session);
      await sessions.start({
        ...session,
        drills: session.drills.slice(0, 1),
        tasks: [],
        currentAttempt: null,
      });

      expect(await db.sessionDrills.count()).toBe(1);
    });

    it('load nothing when no session is saved', async () => {
      expect(await sessions.load()).toEqual({ session: null, discarded: false });
    });
  });

  describe('save', () => {
    it('rewrites the state and keeps startedAt', async () => {
      const session = startTestSession();
      await sessions.start(session);
      const before = await db.session.get('current');

      const played: ISession = {
        ...session,
        tasks: session.tasks.map((task, index) => ({ ...task, done: index === 0 })),
        currentAttempt: {
          ...session.currentAttempt!,
          phase: EAttemptPhase.Wrong,
          wrongMove: 'a2a3',
        },
      };
      await sessions.save(played);
      await sessions.save(played);

      expect((await sessions.load()).session).toEqual(played);

      const after = await db.session.get('current');
      expect(after!.startedAt).toBe(before!.startedAt);
      expect(after!.updatedAt).toBeGreaterThanOrEqual(before!.updatedAt);
      expect(after!.writeId).not.toBe(before!.writeId);
    });

    it('writes quick saves one after another, the last one winning', async () => {
      const session = startTestSession();
      const first = { ...session, tasks: session.tasks.map((task) => ({ ...task, done: true })) };
      const second = { ...session, currentAttempt: null };

      // Not awaited one by one, since a move and the app's reply can be saved this close together.
      const start = sessions.start(session);
      const saves = [sessions.save(session), sessions.save(first), sessions.save(second)];
      await Promise.all([start, ...saves]);

      expect((await sessions.load()).session).toEqual(second);
    });

    it('refuses to write once another tab wrote the session', async () => {
      const session = startTestSession();
      const otherTab = new SessionRepository(db);

      await sessions.start(session);
      await otherTab.load();
      await otherTab.save(session);

      await expect(sessions.save(session)).rejects.toMatchObject({
        code: ERepositoryErrorCode.SessionConflict,
      });

      // This tab stays blocked even though nothing changed since the failed save.
      await expect(sessions.save(session)).rejects.toMatchObject({
        code: ERepositoryErrorCode.SessionConflict,
      });

      // Loading again takes the session back.
      await sessions.load();
      await expect(sessions.save(session)).resolves.toBeUndefined();
    });

    it('refuses to write once another tab started a session in the same millisecond', async () => {
      vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
      const session = startTestSession();
      const otherTab = new SessionRepository(db);

      await sessions.start(session);
      await otherTab.start(session);

      await expect(sessions.save(session)).rejects.toMatchObject({
        code: ERepositoryErrorCode.SessionConflict,
      });
    });

    it('refuses to write once another tab ended the session and started a new one', async () => {
      vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
      const session = startTestSession();
      const otherTab = new SessionRepository(db);

      await sessions.start(session);
      await otherTab.clear();
      await otherTab.start(session);

      await expect(sessions.save(session)).rejects.toMatchObject({
        code: ERepositoryErrorCode.SessionConflict,
      });
    });

    it('refuses to write after another tab ended the session', async () => {
      const session = startTestSession();
      const otherTab = new SessionRepository(db);

      await sessions.start(session);
      await otherTab.clear();

      await expect(sessions.save(session)).rejects.toMatchObject({
        code: ERepositoryErrorCode.SessionConflict,
      });
    });
  });

  describe('invalid data', () => {
    it('is refused by start when a task points at a missing drill, writing nothing', async () => {
      const session = startTestSession();

      await expect(
        sessions.start({ ...session, drills: session.drills.slice(1) }),
      ).rejects.toMatchObject({ code: ERepositoryErrorCode.InvalidData });
      expect(await db.session.count()).toBe(0);
      expect(await db.sessionDrills.count()).toBe(0);
    });

    it('is refused by save, leaving the saved state as it was', async () => {
      const session = startTestSession();
      await sessions.start(session);
      const before = await db.session.get('current');

      await expect(
        sessions.save({ ...session, tasks: session.tasks.slice(1) }),
      ).rejects.toMatchObject({ code: ERepositoryErrorCode.InvalidData });
      expect(await db.session.get('current')).toEqual(before);
    });
  });

  describe('corrupt sessions', () => {
    it('are discarded when the state row is invalid', async () => {
      await sessions.start(startTestSession());
      await db.session.update('current', { tasks: 'broken' as never });

      expect(await sessions.load()).toEqual({ session: null, discarded: true });
      expect(await db.session.count()).toBe(0);
      expect(await db.sessionDrills.count()).toBe(0);
    });

    it('are discarded when a task points at a missing drill', async () => {
      await sessions.start(startTestSession());
      await db.sessionDrills.delete(1);

      expect(await sessions.load()).toEqual({ session: null, discarded: true });
    });
  });

  describe('onDiscard', () => {
    it('calls the listeners when load discards a session, and not after they stop', async () => {
      const listener = vi.fn();
      const stop = sessions.onDiscard(listener);
      await sessions.start(startTestSession());
      await db.sessionDrills.delete(1);

      await sessions.load();
      expect(listener).toHaveBeenCalledOnce();

      stop();
      await sessions.start(startTestSession());
      await db.sessionDrills.delete(1);
      await sessions.load();
      expect(listener).toHaveBeenCalledOnce();
    });

    it('does not call the listeners when load finds a readable session or none', async () => {
      const listener = vi.fn();
      sessions.onDiscard(listener);

      await sessions.load();
      await sessions.start(startTestSession());
      await sessions.load();

      expect(listener).not.toHaveBeenCalled();
    });

    it('tells the first listener about a discard that happened before anyone listened', async () => {
      await sessions.start(startTestSession());
      await db.sessionDrills.delete(1);
      await sessions.load();

      const first = vi.fn();
      const second = vi.fn();
      sessions.onDiscard(first);
      sessions.onDiscard(second);

      expect(first).toHaveBeenCalledOnce();
      expect(second).not.toHaveBeenCalled();
    });
  });

  describe('readProgress', () => {
    it('reads null when no session is saved', async () => {
      expect(await sessions.readProgress()).toBeNull();
    });

    it('counts the done tasks of the saved session', async () => {
      const session = startTestSession();
      await sessions.start(session);
      expect(await sessions.readProgress()).toEqual({ done: 0, total: session.tasks.length });

      const tasks = session.tasks.map((task, index) => ({ ...task, done: index === 0 }));
      await sessions.save({ ...session, tasks });
      expect(await sessions.readProgress()).toEqual({ done: 1, total: session.tasks.length });
    });

    it('reads an invalid state row as unreadable, and leaves it for load to discard', async () => {
      await sessions.start(startTestSession());
      await db.session.update('current', { tasks: 'broken' as never });

      expect(await sessions.readProgress()).toBe('unreadable');
      expect(await db.session.count()).toBe(1);
    });
  });

  describe('clear', () => {
    it('deletes both tables', async () => {
      await sessions.start(startTestSession());
      await sessions.clear();

      expect(await db.session.count()).toBe(0);
      expect(await db.sessionDrills.count()).toBe(0);
    });
  });
});
