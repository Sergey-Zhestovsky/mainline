import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { parsePgn } from '@/core/pgn/pgn';
import {
  EAttemptPhase,
  EHintLevel,
  ESessionOrder,
  ESessionType,
  ETargetSide,
  type ISessionStartInput,
} from '@/core/training/types';

import { useTrainingSession } from './useTrainingSession';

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

const AS_WHITE = createInput(ETargetSide.White);
const AS_BLACK = createInput(ETargetSide.Black);

describe('useTrainingSession', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('plays the app move after the reply delay', () => {
    const { result } = renderHook(() => useTrainingSession(AS_BLACK, 300));
    expect(result.current.session.currentAttempt?.phase).toBe(EAttemptPhase.AppToMove);

    act(() => vi.advanceTimersByTime(299));
    expect(result.current.session.currentAttempt?.played).toEqual([]);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.session.currentAttempt?.played).toEqual(['e2e4']);
    expect(result.current.session.currentAttempt?.phase).toBe(EAttemptPhase.UserToMove);
  });

  it('replies to a user move', () => {
    const { result } = renderHook(() => useTrainingSession(AS_WHITE));

    act(() => result.current.dispatch({ type: 'userMove', uci: 'e2e4' }));
    expect(result.current.session.currentAttempt?.phase).toBe(EAttemptPhase.AppToMove);

    act(() => vi.advanceTimersByTime(500));
    expect(result.current.session.currentAttempt?.played).toEqual(['e2e4', 'e7e5']);
  });

  it('shows a hint on the user move', () => {
    const { result } = renderHook(() => useTrainingSession(AS_WHITE));

    act(() => result.current.dispatch({ type: 'hint' }));
    expect(result.current.session.currentAttempt?.hint).toEqual({
      level: EHintLevel.Piece,
      uci: 'e2e4',
    });
  });

  it('goes on to the next drill and ends the session after the last one', () => {
    const { result } = renderHook(() => useTrainingSession(AS_WHITE));

    act(() => result.current.dispatch({ type: 'userMove', uci: 'e2e4' }));
    act(() => vi.advanceTimersByTime(500));
    act(() => result.current.dispatch({ type: 'userMove', uci: 'g1f3' }));
    expect(result.current.session.currentAttempt?.phase).toBe(EAttemptPhase.Complete);

    act(() => result.current.dispatch({ type: 'nextDrill' }));
    expect(result.current.session.currentAttempt).toBeNull();
  });

  it('starts a new session when the input changes, dropping the pending reply', () => {
    const { result, rerender } = renderHook(({ input }) => useTrainingSession(input), {
      initialProps: { input: AS_WHITE },
    });

    act(() => result.current.dispatch({ type: 'userMove', uci: 'e2e4' }));
    rerender({ input: AS_BLACK });

    expect(result.current.session.currentAttempt?.side).toBe('black');
    expect(result.current.session.currentAttempt?.played).toEqual([]);

    // The new session waits a full delay for its own first reply.
    act(() => vi.advanceTimersByTime(499));
    expect(result.current.session.currentAttempt?.played).toEqual([]);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.session.currentAttempt?.played).toEqual(['e2e4']);
  });

  it('stops the reply timer on unmount', () => {
    const { unmount } = renderHook(() => useTrainingSession(AS_BLACK));

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
