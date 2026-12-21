import { afterEach, describe, expect, it, vi } from 'vitest';

import 'fake-indexeddb/auto';

import { ETargetSide } from '@/core/training/types';

import { replaceAllData } from './backup';
import type { TChapterRestore } from './chapter/chapter.types';
import { requestPersistentStorage } from './persistent-storage';
import { chapterRepository, database } from './repositories';
import { DEFAULT_SETTINGS } from './settings/settings.schema';

vi.mock('./persistent-storage', () => ({ requestPersistentStorage: vi.fn() }));

const RESTORED: TChapterRestore = {
  id: 'restored-id',
  name: 'Sicilian Najdorf',
  side: ETargetSide.Black,
  pgn: '1. e4 c5 2. Nf3 d6 *',
  drillCount: 1,
  lineKeys: ['k1'],
  preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
  createdAt: 1000,
  updatedAt: 2000,
};

describe('replaceAllData', () => {
  afterEach(async () => {
    await database.chapters.clear();
    await database.meta.clear();
    vi.mocked(requestPersistentStorage).mockClear();
  });

  it('asks the browser to keep the site’s storage once the chapters are written', async () => {
    await replaceAllData([RESTORED], DEFAULT_SETTINGS);

    expect((await chapterRepository.list()).chapters).toHaveLength(1);
    expect(requestPersistentStorage).toHaveBeenCalledOnce();
  });

  it('does not ask when the backup has no chapters', async () => {
    await replaceAllData([], DEFAULT_SETTINGS);

    expect(requestPersistentStorage).not.toHaveBeenCalled();
  });

  it('does not ask when the restore fails', async () => {
    const twin = { ...RESTORED, id: 'other', name: 'SICILIAN NAJDORF' };

    await expect(replaceAllData([RESTORED, twin], DEFAULT_SETTINGS)).rejects.toThrow();
    expect(requestPersistentStorage).not.toHaveBeenCalled();
  });
});
