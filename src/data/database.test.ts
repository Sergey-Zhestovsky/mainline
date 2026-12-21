import { afterEach, describe, expect, it } from 'vitest';

import 'fake-indexeddb/auto';

import { ETargetSide } from '@/core/training/types';

import { ChapterRepository } from './chapter/chapter-repository';
import { MainlineDatabase } from './database';
import { ERepositoryErrorCode } from './errors';

let db: MainlineDatabase | undefined;

describe('database', () => {
  afterEach(async () => {
    await db?.delete();
    db = undefined;
  });

  describe('run', () => {
    it('returns what the write returns', async () => {
      db = new MainlineDatabase(`test-${crypto.randomUUID()}`);
      await expect(db.run(async () => 42)).resolves.toBe(42);
    });

    it('rejects with a RepositoryError whatever the write throws', async () => {
      db = new MainlineDatabase(`test-${crypto.randomUUID()}`);
      const write = () => Promise.reject(new Error('Disk on fire.'));

      await expect(db.run(write)).rejects.toMatchObject({
        code: ERepositoryErrorCode.Unknown,
      });
    });

    it('reports a duplicate name from the unique index', async () => {
      db = new MainlineDatabase(`test-${crypto.randomUUID()}`);
      const chapter = await new ChapterRepository(db).create({
        name: 'Italian Game',
        side: ETargetSide.White,
        pgn: '1. e4 e5 *',
        drillCount: 1,
        lineKeys: [],
        preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
      });
      const twin = { ...chapter, id: crypto.randomUUID() };

      await expect(db.run(() => db!.chapters.add(twin))).rejects.toMatchObject({
        code: ERepositoryErrorCode.DuplicateName,
      });
    });
  });
});
