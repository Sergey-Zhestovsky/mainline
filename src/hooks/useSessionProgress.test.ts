import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import 'fake-indexeddb/auto';

import { parsePgn } from '@/core/pgn/pgn';
import { startSession } from '@/core/training/session';
import { ESessionOrder, ESessionType, ETargetSide } from '@/core/training/types';
import { database, sessionRepository } from '@/data/repositories';

import { useSessionProgress } from './useSessionProgress';

/** Builds a session on a chapter with two drills. */
const createSession = () => {
  const parsed = parsePgn('1. e4 e5 (1... c5 2. Nf3) 2. Nf3 Nc6 *');
  if (!parsed.ok) throw new Error(parsed.error.message);

  const chapter = { id: 'c1', name: 'Open games', side: ETargetSide.White, drills: parsed.drills };
  const input = {
    type: ESessionType.Train,
    chapters: [chapter],
    sidePick: ETargetSide.White,
    order: ESessionOrder.Sequence,
  };

  return startSession(input, () => 0.5);
};

describe('useSessionProgress', () => {
  beforeEach(async () => {
    await sessionRepository.clear();
  });

  it('reads null when no session is saved', async () => {
    const { result } = renderHook(() => useSessionProgress());

    await waitFor(() => expect(result.current).toBeNull());
  });

  it('follows the saved session as it is started and played', async () => {
    const session = createSession();
    const { result } = renderHook(() => useSessionProgress());

    await act(() => sessionRepository.start(session));
    await waitFor(() => expect(result.current).toEqual({ done: 0, total: 2 }));

    const played = {
      ...session,
      tasks: session.tasks.map((task, index) => ({ ...task, done: index === 0 })),
    };
    await act(() => sessionRepository.save(played));
    await waitFor(() => expect(result.current).toEqual({ done: 1, total: 2 }));
  });

  it('reads a corrupt session as unreadable', async () => {
    const { result } = renderHook(() => useSessionProgress());

    await act(async () => {
      await database.session.put({ id: 'current' } as never);
    });

    await waitFor(() => expect(result.current).toBe('unreadable'));
  });
});
