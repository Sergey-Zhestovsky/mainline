import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import 'fake-indexeddb/auto';

import { parsePgn } from '@/core/pgn/pgn';
import { pgnParser } from '@/core/pgn/pgn-parser';
import { startSession } from '@/core/training/session';
import { ESessionOrder, ESessionType, ETargetSide } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { sessionRepository } from '@/data/repositories';
import { ESound, playSounds } from '@/utils/sounds';

import { useStartSession } from './useStartSession';

const startTraining = vi.fn<(input: unknown) => Promise<void>>();
const showToast = vi.fn();

vi.mock('@/hooks/useTrainingSession', () => ({
  useTrainingSession: () => ({ start: startTraining, end: vi.fn() }),
}));

/** The sound setting the hook reads. */
const settings = { sound: true };

vi.mock('@/hooks/useSettings', () => ({
  useSettings: () => ({ settings, setSettings: vi.fn() }),
}));

vi.mock('@/utils/sounds', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/sounds')>()),
  playSounds: vi.fn(),
}));

vi.mock('@/ui/Toast/useToast', () => ({
  useToast: () => ({ show: showToast, close: vi.fn() }),
}));

/** Builds a chapter row from its PGN. */
const createChapter = (pgn: string): IChapterRecord => {
  return {
    id: 'c1',
    name: 'Open games',
    nameKey: 'open games',
    side: ETargetSide.White,
    pgn,
    drillCount: 2,
    lineKeys: [],
    preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
    createdAt: 0,
    updatedAt: 0,
  };
};

const PGN = '1. e4 e5 (1... c5 2. Nf3) 2. Nf3 Nc6 *';

/** Builds a request to train the chapter. */
const createRequest = (pgn = PGN) => {
  return {
    type: ESessionType.Train,
    chapters: [createChapter(pgn)],
    order: ESessionOrder.Sequence,
    sidePick: ETargetSide.Both,
  };
};

/** Saves a session, as if one had been started earlier. */
const saveSession = async () => {
  const parsed = parsePgn(PGN);
  if (!parsed.ok) throw new Error(parsed.error.message);

  const chapter = { id: 'c0', name: 'Saved', side: ETargetSide.White, drills: parsed.drills };
  const input = { ...createRequest(), chapters: [chapter] };
  await sessionRepository.start(startSession(input, Math.random));
};

describe('useStartSession', () => {
  beforeEach(async () => {
    startTraining.mockReset();
    showToast.mockReset();
    vi.mocked(playSounds).mockClear();
    settings.sound = true;
    await sessionRepository.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts at once with the chapters parsed into drills when no session is saved', async () => {
    const { result } = renderHook(() => useStartSession());

    await act(() => result.current.requestStart(createRequest()));

    expect(result.current.pendingStart).toBeNull();
    expect(startTraining).toHaveBeenCalledWith({
      type: ESessionType.Train,
      chapters: [
        {
          id: 'c1',
          name: 'Open games',
          side: ETargetSide.White,
          drills: expect.any(Array) as unknown,
        },
      ],
      order: ESessionOrder.Sequence,
      sidePick: ETargetSide.Both,
    });
  });

  it('asks before replacing a saved session, and starts only once confirmed', async () => {
    await saveSession();
    const { result } = renderHook(() => useStartSession());

    await act(() => result.current.requestStart(createRequest()));

    expect(startTraining).not.toHaveBeenCalled();
    expect(result.current.pendingStart?.savedProgress).toEqual({ done: 0, total: 2 });

    act(() => result.current.confirmStart());

    expect(result.current.pendingStart).toBeNull();
    expect(startTraining).toHaveBeenCalledTimes(1);
  });

  it('trains only the drills picked by line key', async () => {
    const parsed = parsePgn(PGN);
    if (!parsed.ok) throw new Error(parsed.error.message);
    const picked = parsed.drills[1]!;
    const { result } = renderHook(() => useStartSession());

    await act(() => result.current.requestStart({ ...createRequest(), drillKeys: [picked.key] }));

    const input = startTraining.mock.calls[0]![0] as { chapters: { drills: { key: string }[] }[] };
    expect(input.chapters[0]!.drills.map((drill) => drill.key)).toEqual([picked.key]);
  });

  it('says so and starts nothing when none of the picked drills is left', async () => {
    const { result } = renderHook(() => useStartSession());

    await act(() => {
      return result.current.requestStart({ ...createRequest(), drillKeys: ['0000000000000000'] });
    });

    expect(startTraining).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith({
      tone: 'error',
      title: '"Open games" could not be read.',
      description: 'The drills you picked are no longer in it.',
    });
  });

  it('keeps the saved session when the warning is cancelled', async () => {
    await saveSession();
    const { result } = renderHook(() => useStartSession());
    await act(() => result.current.requestStart(createRequest()));

    act(() => result.current.cancelStart());

    expect(result.current.pendingStart).toBeNull();
    expect(startTraining).not.toHaveBeenCalled();
  });

  it('shows a toast and starts nothing when a chapter’s PGN cannot be read', async () => {
    const { result } = renderHook(() => useStartSession());

    await act(() => result.current.requestStart(createRequest('1. e4 e4 *')));

    expect(startTraining).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith(
      expect.objectContaining({ tone: 'error', title: '"Open games" could not be read.' }),
    );
  });

  it('shows a toast when the session cannot be saved', async () => {
    startTraining.mockRejectedValue(
      new RepositoryError(ERepositoryErrorCode.StorageFull, 'Quota exceeded'),
    );
    const { result } = renderHook(() => useStartSession());

    await act(() => result.current.requestStart(createRequest()));

    expect(showToast).toHaveBeenCalledWith({
      tone: 'error',
      title: 'The session could not be started',
      description: 'Site storage is full.',
    });
    expect(playSounds).not.toHaveBeenCalled();
  });

  it('plays the session-start sound once the session starts', async () => {
    const { result } = renderHook(() => useStartSession());

    await act(() => result.current.requestStart(createRequest()));

    expect(playSounds).toHaveBeenCalledWith([ESound.SessionStart]);
  });

  it('plays no sound when sounds are off', async () => {
    settings.sound = false;
    const { result } = renderHook(() => useStartSession());

    await act(() => result.current.requestStart(createRequest()));

    expect(startTraining).toHaveBeenCalled();
    expect(playSounds).not.toHaveBeenCalled();
  });

  it('shows a toast and starts nothing when the PGN parser fails', async () => {
    vi.spyOn(pgnParser, 'processPgn').mockRejectedValue(new Error('The PGN worker stopped.'));
    const { result } = renderHook(() => useStartSession());

    await act(() => result.current.requestStart(createRequest()));

    expect(startTraining).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith(
      expect.objectContaining({ tone: 'error', title: 'The session could not be started' }),
    );
  });

  it('shows a toast and starts nothing when the saved session cannot be checked', async () => {
    vi.spyOn(sessionRepository, 'readProgress').mockRejectedValue(new Error('Storage failed'));
    const { result } = renderHook(() => useStartSession());

    await act(() => result.current.requestStart(createRequest()));

    expect(startTraining).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith(
      expect.objectContaining({ tone: 'error', title: 'The session could not be started' }),
    );
  });
});
