import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import 'fake-indexeddb/auto';

import { ETargetSide } from '@/core/training/types';
import { chapterRepository, database } from '@/data/repositories';

import { useIsChapterNameTaken } from './useIsChapterNameTaken';

const NAJDORF = {
  name: 'Sicilian Najdorf',
  side: ETargetSide.Black,
  pgn: '1. e4 c5 2. Nf3 d6 *',
  drillCount: 1,
  lineKeys: ['e4 c5 Nf3 d6'],
};

describe('useIsChapterNameTaken', () => {
  beforeEach(async () => {
    await database.chapters.clear();
  });

  it('tells a taken name, ignoring case and spacing but not the chapter being edited', async () => {
    const chapter = await chapterRepository.create(NAJDORF);

    const taken = renderHook(() => useIsChapterNameTaken(' sicilian  najdorf'));
    const own = renderHook(() => useIsChapterNameTaken('Sicilian Najdorf', chapter.id));
    const free = renderHook(() => useIsChapterNameTaken('Italian'));

    await waitFor(() => expect(taken.result.current).toBe(true));
    await waitFor(() => expect(own.result.current).toBe(false));
    await waitFor(() => expect(free.result.current).toBe(false));
  });

  it('answers again when the name changes, and when a chapter takes the name', async () => {
    const { result, rerender } = renderHook(({ name }) => useIsChapterNameTaken(name), {
      initialProps: { name: 'Italian' },
    });
    await waitFor(() => expect(result.current).toBe(false));

    await chapterRepository.create(NAJDORF);
    rerender({ name: 'Sicilian Najdorf' });

    await waitFor(() => expect(result.current).toBe(true));
  });
});
