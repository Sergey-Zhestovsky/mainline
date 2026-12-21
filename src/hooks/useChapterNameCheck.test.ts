import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import 'fake-indexeddb/auto';

import { ETargetSide } from '@/core/training/types';
import { CHAPTER_NAME_MAX_GRAPHEMES } from '@/data/chapter/chapter-name';
import { chapterRepository, database } from '@/data/repositories';

import { useChapterNameCheck } from './useChapterNameCheck';

const NAJDORF = {
  name: 'Sicilian Najdorf',
  side: ETargetSide.Black,
  pgn: '1. e4 c5 2. Nf3 d6 *',
  drillCount: 1,
  lineKeys: ['e4 c5 Nf3 d6'],
  preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
};

const TAKEN_ISSUE = 'Name already exists. Pick another name.';

describe('useChapterNameCheck', () => {
  beforeEach(async () => {
    await database.chapters.clear();
  });

  it('refuses a taken name, ignoring case and spacing but not the chapter being edited', async () => {
    const chapter = await chapterRepository.create(NAJDORF);

    const taken = renderHook(() => useChapterNameCheck(' sicilian  najdorf'));
    const own = renderHook(() => useChapterNameCheck('Sicilian Najdorf', chapter.id));
    const free = renderHook(() => useChapterNameCheck('Italian'));

    await waitFor(() =>
      expect(taken.result.current).toEqual({ issue: TAKEN_ISSUE, isValid: false }),
    );
    await waitFor(() => expect(own.result.current).toEqual({ issue: null, isValid: true }));
    await waitFor(() => expect(free.result.current).toEqual({ issue: null, isValid: true }));
  });

  it('checks again when the name changes', async () => {
    await chapterRepository.create(NAJDORF);

    const { result, rerender } = renderHook(({ name }) => useChapterNameCheck(name), {
      initialProps: { name: 'Italian' },
    });

    await waitFor(() => expect(result.current.isValid).toBe(true));
    rerender({ name: 'Sicilian Najdorf' });
    await waitFor(() => expect(result.current.issue).toBe(TAKEN_ISSUE));
  });

  it('refuses a name that is too long or spans lines, and an empty one without an issue', async () => {
    const long = renderHook(() => useChapterNameCheck('a'.repeat(CHAPTER_NAME_MAX_GRAPHEMES + 1)));
    const lines = renderHook(() => useChapterNameCheck('Sicilian\nNajdorf'));
    const empty = renderHook(() => useChapterNameCheck('  '));

    await waitFor(() => expect(long.result.current.issue).toMatch(/too long/));
    await waitFor(() => expect(lines.result.current.issue).toBe('Name must be one line of text.'));
    await waitFor(() => expect(empty.result.current).toEqual({ issue: null, isValid: false }));
    expect(long.result.current.isValid).toBe(false);
    expect(lines.result.current.isValid).toBe(false);
  });
});
