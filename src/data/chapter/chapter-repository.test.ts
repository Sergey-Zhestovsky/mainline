import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import 'fake-indexeddb/auto';

import { ETargetSide } from '@/core/training/types';

import { MainlineDatabase } from '../database';
import { ERepositoryErrorCode } from '../errors';
import { requestPersistentStorage } from '../persistent-storage';
import { ChapterRepository } from './chapter-repository';
import type { IChapterRecord, TChapterWrite, TChapterRestore } from './chapter.types';

vi.mock('../persistent-storage', () => ({ requestPersistentStorage: vi.fn() }));

const NAJDORF: TChapterWrite = {
  name: 'Sicilian Najdorf',
  side: ETargetSide.Black,
  pgn: '1. e4 c5 2. Nf3 d6 *',
  drillCount: 1,
  lineKeys: ['k1'],
  preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
};

const ITALIAN: TChapterWrite = {
  name: 'Italian',
  side: ETargetSide.White,
  pgn: '1. e4 e5 (1... c5) 2. Nf3 *',
  drillCount: 2,
  lineKeys: ['k1', 'k2'],
  preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
};

let db: MainlineDatabase;
let chapters: ChapterRepository;

describe('ChapterRepository', () => {
  beforeEach(async () => {
    // A unique name per test, so each test starts from empty tables.
    db = new MainlineDatabase(`test-${crypto.randomUUID()}`);
    chapters = new ChapterRepository(db);
  });

  afterEach(async () => {
    await db.delete();
    vi.mocked(requestPersistentStorage).mockClear();
  });

  describe('name rules', () => {
    const expectRefusedName = (name: string) => {
      return expect(chapters.create({ ...NAJDORF, name })).rejects.toMatchObject({
        code: ERepositoryErrorCode.InvalidData,
      });
    };

    it('accept any language and emoji', async () => {
      const created = await chapters.create({ ...NAJDORF, name: 'Сицилианская защита ♟️' });
      expect(created.name).toBe('Сицилианская защита ♟️');
    });

    it('refuse a name that is empty once trimmed', async () => {
      await expectRefusedName('   ');
    });

    it('count an emoji as one character', async () => {
      await expect(chapters.create({ ...NAJDORF, name: '👨‍👩‍👧'.repeat(80) })).resolves.toBeDefined();
      await expectRefusedName('👨‍👩‍👧'.repeat(81));
    });

    it('refuse control characters and line breaks', async () => {
      for (const name of ['Line\nbreak', 'Tab\there', 'Sep\u2028arator', 'Bell\u0007']) {
        await expectRefusedName(name);
      }
    });
  });

  describe('names', () => {
    it('are saved NFC-normalized and trimmed, with a key that ignores case and spacing', async () => {
      // "é" written as "e" plus a combining accent becomes one code point.
      const created = await chapters.create({ ...NAJDORF, name: '  Re\u0301ti   OPENING ' });

      expect(created).toMatchObject({ name: 'R\u00e9ti   OPENING', nameKey: 'r\u00e9ti opening' });
    });
  });

  describe('isNameTaken', () => {
    it('matches a name ignoring case, spacing and Unicode form, but not the chapter being edited', async () => {
      const created = await chapters.create({ ...NAJDORF, name: 'R\u00e9ti Opening' });

      expect(await chapters.isNameTaken('  re\u0301ti   OPENING ')).toBe(true);
      expect(await chapters.isNameTaken('R\u00e9ti Opening', created.id)).toBe(false);
      expect(await chapters.isNameTaken('R\u00e9ti')).toBe(false);
    });
  });

  describe('create', () => {
    it('saves a chapter that get and list return', async () => {
      const created = await chapters.create({ ...NAJDORF, name: '  Sicilian Najdorf ' });

      expect(created).toMatchObject({ ...NAJDORF, nameKey: 'sicilian najdorf' });
      expect(created.createdAt).toBe(created.updatedAt);
      expect(await chapters.get(created.id)).toEqual(created);
      expect(await chapters.list()).toEqual({ chapters: [created], unreadableCount: 0 });
    });

    it('asks the browser to keep the site’s storage once the chapter is saved', async () => {
      await chapters.create(NAJDORF);

      expect(requestPersistentStorage).toHaveBeenCalledOnce();
    });

    it('does not ask when the chapter is not saved', async () => {
      await chapters.create(NAJDORF);
      vi.mocked(requestPersistentStorage).mockClear();

      await expect(chapters.create(NAJDORF)).rejects.toThrow();
      expect(requestPersistentStorage).not.toHaveBeenCalled();
    });

    it('refuses a name another chapter has, in any case', async () => {
      await chapters.create(NAJDORF);

      await expect(
        chapters.create({ ...ITALIAN, name: 'SICILIAN  najdorf' }),
      ).rejects.toMatchObject({
        code: ERepositoryErrorCode.DuplicateName,
      });
    });

    it('refuses an invalid name', async () => {
      await expect(chapters.create({ ...NAJDORF, name: ' ' })).rejects.toMatchObject({
        code: ERepositoryErrorCode.InvalidData,
      });
    });
  });

  describe('update', () => {
    it('replaces the PGN with its derived fields and keeps createdAt', async () => {
      const created = await chapters.create(NAJDORF);
      const content = {
        pgn: '1. e4 c5 *',
        drillCount: 1,
        lineKeys: ['k9'],
        preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
      };

      const updated = await chapters.update(created.id, { content, side: ETargetSide.Both });

      expect(updated).toMatchObject({ ...content, name: NAJDORF.name, side: ETargetSide.Both });
      expect(updated.createdAt).toBe(created.createdAt);
      expect(updated.updatedAt).toBeGreaterThanOrEqual(created.updatedAt);
      expect(await chapters.get(created.id)).toEqual(updated);
    });

    it('renames, keeping the name unique', async () => {
      const najdorf = await chapters.create(NAJDORF);
      await chapters.create(ITALIAN);

      const renamed = await chapters.update(najdorf.id, { name: 'Najdorf' });
      expect(renamed).toMatchObject({ name: 'Najdorf', nameKey: 'najdorf' });

      await expect(chapters.update(najdorf.id, { name: 'italian' })).rejects.toMatchObject({
        code: ERepositoryErrorCode.DuplicateName,
      });
    });

    it('throws NotFound for an unknown id', async () => {
      await expect(chapters.update('missing', { name: 'x' })).rejects.toMatchObject({
        code: ERepositoryErrorCode.NotFound,
      });
    });
  });

  describe('replaceAll', () => {
    const RESTORED: TChapterRestore = {
      ...NAJDORF,
      id: 'restored-id',
      createdAt: 1000,
      updatedAt: 2000,
    };

    it('replaces every chapter, keeping ids and times', async () => {
      await chapters.create(ITALIAN);
      await chapters.replaceAll([{ ...RESTORED, name: '  Sicilian Najdorf ' }]);

      expect(await chapters.list()).toEqual({
        chapters: [{ ...RESTORED, nameKey: 'sicilian najdorf' }],
        unreadableCount: 0,
      });
    });

    it('writes nothing when a name is invalid', async () => {
      const existing = await chapters.create(ITALIAN);

      await expect(
        chapters.replaceAll([RESTORED, { ...RESTORED, id: 'other', name: '\n' }]),
      ).rejects.toMatchObject({ code: ERepositoryErrorCode.InvalidData });
      expect((await chapters.list()).chapters).toEqual([existing]);
    });

    it('writes nothing when two chapters share a name', async () => {
      const existing = await chapters.create(ITALIAN);
      const twin = { ...RESTORED, id: 'other', name: 'SICILIAN NAJDORF' };

      await expect(chapters.replaceAll([RESTORED, twin])).rejects.toMatchObject({
        code: ERepositoryErrorCode.DuplicateName,
      });
      expect((await chapters.list()).chapters).toEqual([existing]);
    });
  });

  describe('invalid data', () => {
    const expectInvalidData = (write: Promise<unknown>) => {
      return expect(write).rejects.toMatchObject({ code: ERepositoryErrorCode.InvalidData });
    };

    it('is refused by create, so no unreadable row is saved', async () => {
      await expectInvalidData(chapters.create({ ...NAJDORF, drillCount: 0 }));
      await expectInvalidData(chapters.create({ ...NAJDORF, side: 'left' as ETargetSide }));
      expect(await chapters.list()).toEqual({ chapters: [], unreadableCount: 0 });
    });

    it('is refused by update, leaving the chapter as it was', async () => {
      const created = await chapters.create(NAJDORF);
      const content = {
        pgn: '1. e4 *',
        drillCount: Number.NaN,
        lineKeys: ['k1'],
        preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
      };

      await expectInvalidData(chapters.update(created.id, { content }));
      expect(await chapters.get(created.id)).toEqual(created);
    });

    it('is refused by replaceAll before anything is written', async () => {
      const existing = await chapters.create(ITALIAN);
      const restored = { ...NAJDORF, id: 'restored', createdAt: -1, updatedAt: 0 };

      await expectInvalidData(chapters.replaceAll([restored]));
      expect((await chapters.list()).chapters).toEqual([existing]);
    });
  });

  describe('remove', () => {
    it('deletes the chapter', async () => {
      const created = await chapters.create(NAJDORF);
      await chapters.remove(created.id);

      expect(await chapters.get(created.id)).toBeUndefined();
    });
  });

  describe('findByLineKeys', () => {
    it('returns each chapter sharing a key once', async () => {
      const najdorf = await chapters.create(NAJDORF);
      const italian = await chapters.create(ITALIAN);

      const found = await chapters.findByLineKeys(['k1', 'k2', 'other']);
      expect(found.map((chapter) => chapter.id).toSorted()).toEqual(
        [najdorf.id, italian.id].toSorted(),
      );
      expect(await chapters.findByLineKeys(['k2'])).toEqual([italian]);
      expect(await chapters.findByLineKeys([])).toEqual([]);
    });
  });

  describe('read failures', () => {
    it('reach the caller as a RepositoryError', async () => {
      // Closed and unable to reopen, as after a deletion or an upgrade by a newer version.
      db.close({ disableAutoOpen: true });

      await expect(chapters.list()).rejects.toMatchObject({
        code: ERepositoryErrorCode.Unavailable,
      });
      await expect(chapters.findByLineKeys(['k1'])).rejects.toMatchObject({
        code: ERepositoryErrorCode.Unavailable,
      });
    });
  });

  describe('corrupt rows', () => {
    it('are left out of the list and counted', async () => {
      const created = await chapters.create(NAJDORF);
      await db.chapters.put({
        ...created,
        id: 'broken',
        nameKey: 'broken',
        side: 'left' as ETargetSide,
      });

      expect(await chapters.list()).toEqual({ chapters: [created], unreadableCount: 1 });
      expect(await chapters.get('broken')).toBeUndefined();
    });

    it('include a row whose name breaks the name rules', async () => {
      const created = await chapters.create(NAJDORF);
      await db.chapters.put({ ...created, id: 'two-lines', name: 'Two\nlines', nameKey: 'two' });

      expect(await chapters.list()).toEqual({ chapters: [created], unreadableCount: 1 });
      expect(await chapters.get('two-lines')).toBeUndefined();
    });

    it('include a row without a preview, or with a broken one', async () => {
      const created = await chapters.create(NAJDORF);
      const { preview: _, ...withoutPreview } = created;
      // A row saved before chapters had a preview.
      const old = { ...withoutPreview, id: 'no-preview', nameKey: 'no-preview' } as IChapterRecord;
      await db.chapters.put(old);
      await db.chapters.put({
        ...created,
        id: 'bad-square',
        nameKey: 'bad-square',
        preview: { fen: created.preview.fen, lastMove: ['e9', 'e4'] },
      });

      expect(await chapters.list()).toEqual({ chapters: [created], unreadableCount: 2 });
    });
  });
});
