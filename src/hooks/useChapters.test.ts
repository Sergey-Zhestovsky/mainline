import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import 'fake-indexeddb/auto';

import { ETargetSide } from '@/core/training/types';
import { database } from '@/data/repositories';

import { useChapters } from './useChapters';

const NAJDORF = { name: 'Sicilian Najdorf', side: ETargetSide.Black, pgn: '1. e4 c5 2. Nf3 d6 *' };

/** Renders the hook and waits for its first list. */
const renderChapters = async () => {
  const rendered = renderHook(() => useChapters());
  await waitFor(() => expect(rendered.result.current.isLoading).toBe(false));
  return rendered;
};

describe('useChapters', () => {
  beforeEach(async () => {
    await database.chapters.clear();
  });

  it('imports a chapter with the fields its PGN gives, and lists it', async () => {
    const { result } = await renderChapters();

    let saved: Awaited<ReturnType<typeof result.current.importChapter>> | undefined;
    await act(async () => {
      saved = await result.current.importChapter(NAJDORF);
    });

    expect(saved).toMatchObject({ ok: true, chapter: { ...NAJDORF, drillCount: 1 } });
    await waitFor(() => expect(result.current.chapters).toHaveLength(1));
  });

  it('stores one line key per drill, so duplicate lines can be found', async () => {
    const { result } = await renderChapters();

    const saved = await result.current.importChapter({
      ...NAJDORF,
      pgn: '1. e4 c5 (1... e5 2. Nf3) 2. Nf3 *',
    });
    if (!saved.ok) throw new Error('Import failed.');

    expect(saved.chapter.drillCount).toBe(2);
    expect(new Set(saved.chapter.lineKeys).size).toBe(2);
  });

  it('refuses a PGN that cannot be parsed, saving nothing', async () => {
    const { result } = await renderChapters();

    const saved = await result.current.importChapter({ ...NAJDORF, pgn: '1. e4 e5 2. Qxf7 *' });

    expect(saved.ok).toBe(false);
    expect(await database.chapters.count()).toBe(0);
  });

  it('re-derives the content only when a new PGN is given', async () => {
    const { result } = await renderChapters();
    const imported = await result.current.importChapter(NAJDORF);
    if (!imported.ok) throw new Error('Import failed.');

    const renamed = await result.current.updateChapter(imported.chapter.id, { name: 'Najdorf' });
    expect(renamed).toMatchObject({ ok: true, chapter: { name: 'Najdorf', drillCount: 1 } });

    const pgn = '1. e4 c5 (1... e5 2. Nf3) 2. Nf3 *';
    const edited = await result.current.updateChapter(imported.chapter.id, { pgn });
    expect(edited).toMatchObject({ ok: true, chapter: { name: 'Najdorf', pgn, drillCount: 2 } });
  });

  it('removes a chapter', async () => {
    const { result } = await renderChapters();
    const imported = await result.current.importChapter(NAJDORF);
    if (!imported.ok) throw new Error('Import failed.');

    await act(() => result.current.removeChapter(imported.chapter.id));
    await waitFor(() => expect(result.current.chapters).toHaveLength(0));
  });

  it('finds the chapters that hold any of the given lines', async () => {
    const { result } = await renderChapters();
    const imported = await result.current.importChapter(NAJDORF);
    if (!imported.ok) throw new Error('Import failed.');

    const found = await result.current.findChaptersWithLines([...imported.chapter.lineKeys, 'x']);
    expect(found.map((chapter) => chapter.id)).toEqual([imported.chapter.id]);
    expect(await result.current.findChaptersWithLines(['x'])).toEqual([]);
  });
});
