import { afterEach, describe, expect, it } from 'vitest';

import 'fake-indexeddb/auto';

import { parsePgn } from '@/core/pgn/pgn';
import { ETargetSide } from '@/core/training/types';

import { ChapterRepository } from './chapter/chapter-repository';
import { MainlineDatabase } from './database';
import { ERepositoryErrorCode } from './errors';
import { SEED_CHAPTER } from './seed';

let db: MainlineDatabase | undefined;

describe('database', () => {
  afterEach(async () => {
    await db?.delete();
    db = undefined;
  });

  describe('seed chapter', () => {
    it('matches what the PGN pipeline gives for its PGN', () => {
      const result = parsePgn(SEED_CHAPTER.pgn);
      if (!result.ok) throw new Error(result.error.message);

      expect(SEED_CHAPTER.drillCount).toBe(result.drills.length);
      expect(SEED_CHAPTER.lineKeys).toEqual(result.drills.map((drill) => drill.key));
    });

    it('has the name and name key that create would save', async () => {
      db = new MainlineDatabase(`test-${crypto.randomUUID()}`);
      await db.chapters.clear();

      const created = await new ChapterRepository(db).create(SEED_CHAPTER);
      expect({ name: created.name, nameKey: created.nameKey }).toEqual({
        name: SEED_CHAPTER.name,
        nameKey: SEED_CHAPTER.nameKey,
      });
    });

    it('is the only chapter of a new database', async () => {
      db = new MainlineDatabase(`test-${crypto.randomUUID()}`);
      const chapters = await db.chapters.toArray();

      expect(chapters).toHaveLength(1);
      expect(chapters[0]).toMatchObject({
        name: 'Italian Game: Evans Gambit',
        nameKey: 'italian game: evans gambit',
        side: ETargetSide.White,
        pgn: SEED_CHAPTER.pgn,
        drillCount: SEED_CHAPTER.drillCount,
        lineKeys: SEED_CHAPTER.lineKeys,
      });
    });

    it('is not added again once deleted', async () => {
      db = new MainlineDatabase(`test-${crypto.randomUUID()}`);
      await db.chapters.clear();
      db.close();

      db = new MainlineDatabase(db.name);
      expect(await db.chapters.count()).toBe(0);
    });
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
      const [seed] = await db.chapters.toArray();
      const twin = { ...seed!, id: crypto.randomUUID() };

      await expect(db.run(() => db!.chapters.add(twin))).rejects.toMatchObject({
        code: ERepositoryErrorCode.DuplicateName,
      });
    });
  });
});
