import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import 'fake-indexeddb/auto';

import { parsePgn } from '@/core/pgn/pgn';
import { ESessionOrder, ESessionType, ETargetSide } from '@/core/training/types';
import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { database, sessionRepository } from '@/data/repositories';

import { useTrainingSession } from './useTrainingSession';

const navigate = vi.fn();
const location: { href: string; state: { returnTo?: string } } = {
  href: '/chapters/c1?tab=lines',
  state: {},
};

const showToast = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  useRouter: () => ({ state: { location } }),
}));

vi.mock('@/ui/Toast/useToast', () => ({
  useToast: () => ({ show: showToast, close: vi.fn() }),
}));

/** Builds a session start input from a chapter with two drills. */
const createStartInput = () => {
  const parsed = parsePgn('1. e4 e5 (1... c5 2. Nf3) 2. Nf3 Nc6 *');
  if (!parsed.ok) throw new Error(parsed.error.message);

  const chapter = { id: 'c1', name: 'Open games', side: ETargetSide.White, drills: parsed.drills };
  return {
    type: ESessionType.Train,
    chapters: [chapter],
    sidePick: ETargetSide.White,
    order: ESessionOrder.Sequence,
  };
};

describe('useTrainingSession', () => {
  beforeEach(async () => {
    navigate.mockReset();
    showToast.mockReset();
    vi.restoreAllMocks();
    location.state = {};
    await sessionRepository.clear();
  });

  it('starts a session and opens it with the page it started from in the history state', async () => {
    const { result } = renderHook(() => useTrainingSession());

    await act(() => result.current.start(createStartInput()));

    expect(await sessionRepository.readProgress()).toEqual({ done: 0, total: 2 });
    expect(navigate).toHaveBeenCalledWith({
      to: '/training',
      state: { returnTo: location.href },
    });
  });

  it('shows a toast and stays on the page when the session cannot be saved', async () => {
    vi.spyOn(sessionRepository, 'start').mockRejectedValue(
      new RepositoryError(ERepositoryErrorCode.StorageFull, 'Quota exceeded'),
    );
    const { result } = renderHook(() => useTrainingSession());

    await act(() => result.current.start(createStartInput()));

    expect(navigate).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith({
      tone: 'error',
      title: 'The session could not be started',
      description: 'Site storage is full.',
    });
  });

  it('ends the session and returns to the page it started from', async () => {
    const { result } = renderHook(() => useTrainingSession());
    await act(() => result.current.start(createStartInput()));
    location.state = { returnTo: '/chapters/c1?tab=lines' };

    await act(() => result.current.end());

    expect(await database.session.count()).toBe(0);
    expect(navigate).toHaveBeenLastCalledWith({ href: '/chapters/c1?tab=lines' });
  });

  it.each([
    ['no page was given', {}],
    ['the page leaves the app', { returnTo: '//elsewhere.example' }],
  ])('ends on the fallback page when %s', async (_, state) => {
    location.state = state;
    const { result } = renderHook(() => useTrainingSession());

    await act(() => result.current.end());

    expect(navigate).toHaveBeenCalledWith({ href: '/' });
  });
});
