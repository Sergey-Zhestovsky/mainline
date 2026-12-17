import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { parsePgn } from '@/core/pgn/pgn';
import { ESide, type IDrill } from '@/core/pgn/types';
import { EAttemptPhase } from '@/core/training/types';

import { useDrillAttempt } from './useDrillAttempt';

const parsed = parsePgn('1. e4 e5 2. Nf3 *');
if (!parsed.ok) throw new Error(parsed.error.message);
const DRILL = parsed.drills[0]!;

describe('useDrillAttempt', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('plays the app move after the reply delay', () => {
    const { result } = renderHook(() => useDrillAttempt(DRILL, ESide.Black, 300));
    expect(result.current.attempt.phase).toBe(EAttemptPhase.AppToMove);

    act(() => vi.advanceTimersByTime(299));
    expect(result.current.attempt.played).toEqual([]);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.attempt.played).toEqual(['e2e4']);
    expect(result.current.attempt.phase).toBe(EAttemptPhase.UserToMove);
  });

  it('replies to a user move', () => {
    const { result } = renderHook(() => useDrillAttempt(DRILL, ESide.White));

    act(() => result.current.dispatch({ type: 'userMove', uci: 'e2e4' }));
    expect(result.current.attempt.phase).toBe(EAttemptPhase.AppToMove);

    act(() => vi.advanceTimersByTime(500));
    expect(result.current.attempt.played).toEqual(['e2e4', 'e7e5']);
  });

  it('starts a new attempt when the side changes, dropping the pending reply', () => {
    const { result, rerender } = renderHook(
      ({ side }: { side: ESide }) => useDrillAttempt(DRILL, side),
      { initialProps: { side: ESide.White } },
    );

    act(() => result.current.dispatch({ type: 'userMove', uci: 'e2e4' }));
    rerender({ side: ESide.Black });

    expect(result.current.attempt.side).toBe(ESide.Black);
    expect(result.current.attempt.played).toEqual([]);

    // The new attempt waits a full delay for its own first reply.
    act(() => vi.advanceTimersByTime(499));
    expect(result.current.attempt.played).toEqual([]);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.attempt.played).toEqual(['e2e4']);
  });

  it('starts a new attempt when the drill changes', () => {
    const other: IDrill = { ...DRILL, key: 'other' };
    const { result, rerender } = renderHook(
      ({ drill }: { drill: IDrill }) => useDrillAttempt(drill, ESide.White),
      { initialProps: { drill: DRILL } },
    );

    act(() => result.current.dispatch({ type: 'userMove', uci: 'e2e4' }));
    rerender({ drill: other });

    expect(result.current.attempt.drill).toBe(other);
    expect(result.current.attempt.played).toEqual([]);
  });

  it('stops the reply timer on unmount', () => {
    const { unmount } = renderHook(() => useDrillAttempt(DRILL, ESide.Black));

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
