import { act, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import 'fake-indexeddb/auto';

import { ETargetSide } from '@/core/training/types';
import { chapterRepository, database } from '@/data/repositories';
import { ToastProvider } from '@/ui/Toast/ToastProvider';

import { useUnreadableChaptersNotice } from './useUnreadableChaptersNotice';

/** Writes a chapter row with no side, so it fails its schema. */
const writeCorruptChapter = async (id: string) => {
  await database.chapters.put({
    id,
    name: `Broken ${id}`,
    nameKey: `broken ${id}`,
    pgn: '1. e4 *',
    drillCount: 1,
    lineKeys: [],
    preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
    createdAt: 0,
    updatedAt: 0,
  } as never);
};

/** Saves a chapter that reads back fine. */
const createChapter = async (name: string) => {
  await chapterRepository.create({
    name,
    side: ETargetSide.White,
    pgn: '1. e4 *',
    drillCount: 1,
    lineKeys: [],
    preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
  });
};

const wrapper = ({ children }: { children: ReactNode }) => {
  return <ToastProvider>{children}</ToastProvider>;
};

describe('useUnreadableChaptersNotice', () => {
  beforeEach(async () => {
    await database.chapters.clear();
  });

  it('says one chapter could not be read, once', async () => {
    await writeCorruptChapter('a');

    renderHook(() => useUnreadableChaptersNotice(), { wrapper });

    expect(await screen.findByText('Corrupt data')).toBeInTheDocument();
    expect(screen.getByText('One chapter could not be read.')).toBeInTheDocument();

    // Reading the list again, as after any change, doesn't repeat the toast.
    await act(() => createChapter('Readable'));
    expect(screen.getAllByText('Corrupt data')).toHaveLength(1);
  });

  it('shows again, with the count, when more chapters turn out unreadable', async () => {
    await writeCorruptChapter('a');
    renderHook(() => useUnreadableChaptersNotice(), { wrapper });
    await screen.findByText('One chapter could not be read.');

    await act(() => writeCorruptChapter('b'));

    expect(await screen.findByText('2 chapters could not be read.')).toBeInTheDocument();
  });

  it('shows nothing when every chapter can be read', async () => {
    await createChapter('Readable');

    renderHook(() => useUnreadableChaptersNotice(), { wrapper });
    await act(() => createChapter('Also readable'));

    expect(screen.queryByText('Corrupt data')).not.toBeInTheDocument();
  });
});
