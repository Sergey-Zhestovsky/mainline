import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import 'fake-indexeddb/auto';

import { parsePgn } from '@/core/pgn/pgn';
import { startSession } from '@/core/training/session';
import {
  EAttemptPhase,
  EHintLevel,
  ESessionOrder,
  ESessionType,
  ETargetSide,
  type ISession,
  type ISessionStartInput,
} from '@/core/training/types';
import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { database, sessionRepository } from '@/data/repositories';
import { SessionRepository } from '@/data/session/session-repository';
import { DEFAULT_SETTINGS } from '@/data/settings/settings.schema';

import { usePlayTrainingSession } from './usePlayTrainingSession';
import { SettingsContext } from './useSettings';

const parsed = parsePgn('1. e4 e5 2. Nf3 *');
if (!parsed.ok) throw new Error(parsed.error.message);

const createInput = (side: ETargetSide): ISessionStartInput => {
  return {
    type: ESessionType.Train,
    chapters: [{ id: 'chapter', name: 'Chapter', side: ETargetSide.Both, drills: parsed.drills }],
    sidePick: side,
    order: ESessionOrder.Sequence,
  };
};

// The hook takes a session that has already started.
const AS_WHITE = startSession(createInput(ETargetSide.White), Math.random);
const AS_BLACK = startSession(createInput(ETargetSide.Black), Math.random);

/** Renders the hook inside settings with the given reply delay. */
const renderPlay = (initial: ISession, replyDelayMs = DEFAULT_SETTINGS.replyDelayMs) => {
  const value = {
    settings: { ...DEFAULT_SETTINGS, replyDelayMs },
    setSettings: () => Promise.resolve({ ...DEFAULT_SETTINGS, replyDelayMs }),
  };

  const wrapper = ({ children }: { children: ReactNode }) => {
    return createElement(SettingsContext, { value }, children);
  };

  return renderHook(({ session }) => usePlayTrainingSession(session), {
    wrapper,
    initialProps: { session: initial },
  });
};

/** Makes every save fail with the given code, or work again with null. */
const mockSaveError = (code: ERepositoryErrorCode | null) => {
  const save = vi.spyOn(sessionRepository, 'save');

  if (code) {
    save.mockRejectedValue(new RepositoryError(code, 'Save failed.'));
  } else {
    save.mockResolvedValue();
  }
};

describe('usePlayTrainingSession', () => {
  describe('playing', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      // Saving is tested below, against the database; fake timers would stall its requests.
      vi.spyOn(sessionRepository, 'save').mockResolvedValue();
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    it('plays the app move after the reply delay', () => {
      const { result } = renderPlay(AS_BLACK, 300);
      expect(result.current.session.currentAttempt?.phase).toBe(EAttemptPhase.AppToMove);

      act(() => vi.advanceTimersByTime(299));
      expect(result.current.session.currentAttempt?.played).toEqual([]);

      act(() => vi.advanceTimersByTime(1));
      expect(result.current.session.currentAttempt?.played).toEqual(['e2e4']);
      expect(result.current.session.currentAttempt?.phase).toBe(EAttemptPhase.UserToMove);
    });

    it('replies to a user move', () => {
      const { result } = renderPlay(AS_WHITE);

      act(() => result.current.dispatch({ type: 'userMove', uci: 'e2e4' }));
      expect(result.current.session.currentAttempt?.phase).toBe(EAttemptPhase.AppToMove);

      act(() => vi.advanceTimersByTime(500));
      expect(result.current.session.currentAttempt?.played).toEqual(['e2e4', 'e7e5']);
    });

    it('shows a hint on the user move', () => {
      const { result } = renderPlay(AS_WHITE);

      act(() => result.current.dispatch({ type: 'hint' }));
      expect(result.current.session.currentAttempt?.hint).toEqual({
        level: EHintLevel.Piece,
        uci: 'e2e4',
      });
    });

    it('goes on to the next drill and ends the session after the last one', () => {
      const { result } = renderPlay(AS_WHITE);

      act(() => result.current.dispatch({ type: 'userMove', uci: 'e2e4' }));
      act(() => vi.advanceTimersByTime(500));
      act(() => result.current.dispatch({ type: 'userMove', uci: 'g1f3' }));
      expect(result.current.session.currentAttempt?.phase).toBe(EAttemptPhase.Complete);

      act(() => result.current.dispatch({ type: 'nextDrill' }));
      expect(result.current.session.currentAttempt).toBeNull();
    });

    it('switches to a new session when one is passed, without saving the old one', () => {
      const { result, rerender } = renderPlay(AS_WHITE);
      act(() => result.current.dispatch({ type: 'hint' }));
      expect(sessionRepository.save).toHaveBeenCalledOnce();

      rerender({ session: AS_BLACK });

      expect(result.current.session).toBe(AS_BLACK);
      expect(sessionRepository.save).toHaveBeenCalledOnce();
    });

    it('stops the reply timer on unmount', () => {
      const { unmount } = renderPlay(AS_BLACK);

      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  describe('saving', () => {
    let initial: ISession;

    beforeEach(async () => {
      initial = startSession(createInput(ETargetSide.White), Math.random);
      await sessionRepository.start(initial);
    });

    it('saves the session after every change', async () => {
      const { result } = renderPlay(initial);

      act(() => result.current.dispatch({ type: 'hint' }));

      await waitFor(async () => {
        const row = await database.session.get('current');
        expect(row?.current?.hint).not.toBeNull();
      });
    });

    it('reports a session another tab took over', async () => {
      const otherTab = new SessionRepository(database);
      await otherTab.load();
      await otherTab.save(initial);

      const { result } = renderPlay(initial);
      act(() => result.current.dispatch({ type: 'hint' }));

      await waitFor(() => expect(result.current.isTakenOver).toBe(true));
    });
  });

  describe('failed saves', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('keeps the same error while saves fail the same way', async () => {
      const first = new RepositoryError(ERepositoryErrorCode.StorageFull, 'First.');
      const second = new RepositoryError(ERepositoryErrorCode.StorageFull, 'Second.');
      const save = vi
        .spyOn(sessionRepository, 'save')
        .mockRejectedValueOnce(first)
        .mockRejectedValueOnce(second);
      const { result } = renderPlay(AS_WHITE);

      act(() => result.current.dispatch({ type: 'hint' }));
      await waitFor(() => expect(result.current.saveError).toBe(first));

      act(() => result.current.dispatch({ type: 'hint' }));
      // The hook handles the second failure before this test does, as it awaited it first.
      await act(async () => {
        await (save.mock.results[1]?.value as Promise<void>).catch(() => {});
      });

      expect(result.current.saveError).toBe(first);
    });

    it('changes the error when saves fail in a new way', async () => {
      mockSaveError(ERepositoryErrorCode.Unknown);
      const { result } = renderPlay(AS_WHITE);

      act(() => result.current.dispatch({ type: 'hint' }));
      await waitFor(() =>
        expect(result.current.saveError?.code).toBe(ERepositoryErrorCode.Unknown),
      );

      mockSaveError(ERepositoryErrorCode.StorageFull);
      act(() => result.current.dispatch({ type: 'hint' }));
      await waitFor(() => {
        expect(result.current.saveError?.code).toBe(ERepositoryErrorCode.StorageFull);
      });
    });

    it('clears the error after a save that works', async () => {
      mockSaveError(ERepositoryErrorCode.Unknown);
      const { result } = renderPlay(AS_WHITE);

      act(() => result.current.dispatch({ type: 'hint' }));
      await waitFor(() => expect(result.current.saveError).not.toBeNull());

      mockSaveError(null);
      act(() => result.current.dispatch({ type: 'hint' }));
      await waitFor(() => expect(result.current.saveError).toBeNull());
    });
  });
});
