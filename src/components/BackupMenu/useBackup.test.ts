import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import 'fake-indexeddb/auto';

import { ETargetSide } from '@/core/training/types';
import { ERepositoryErrorCode } from '@/data/errors';
import { chapterRepository, database, settingsRepository } from '@/data/repositories';
import type { ISessionStateRecord } from '@/data/session/session.types';
import { DEFAULT_SETTINGS } from '@/data/settings/settings.schema';
import { EAnimationSpeed } from '@/data/settings/settings.types';
import { downloadFile } from '@/utils/download-file';

import { useBackup } from './useBackup';
import { BACKUP_FORMAT, BACKUP_VERSION } from './useBackup.schema';
import { EBackupErrorCode, type IBackupContent } from './useBackup.types';

vi.mock('@/utils/download-file', () => ({ downloadFile: vi.fn() }));

const NAJDORF_PGN = '[Event "Najdorf"]\n\n1. e4 c5 2. Nf3 d6 (2... Nc6) 3. d4 *';
const ITALIAN_PGN = '1. e4 e5 2. Nf3 Nc6 3. Bc4 *';

/** Renders the hook and gives its actions. */
const renderBackup = () => renderHook(() => useBackup()).result.current;

/** Exports a backup and gives the text of the file it saves. */
const exportText = async () => {
  vi.mocked(downloadFile).mockClear();
  await renderBackup().exportBackup();
  return vi.mocked(downloadFile).mock.calls[0]![1];
};

/** Writes a backup file's text with the given fields. */
const writeBackup = (fields: Record<string, unknown>) => {
  return JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, ...fields });
};

/** Reads a backup's text, failing the test if it can't be read. */
const readContent = async (text: string): Promise<IBackupContent> => {
  const result = await renderBackup().readBackup(text);
  if (!result.ok) throw new Error(`The backup should read: ${result.error.code}`);
  return result.content;
};

/** Lists the names of the stored chapters. */
const listNames = async () => {
  const { chapters } = await chapterRepository.list();
  return chapters.map((chapter) => chapter.name).toSorted();
};

describe('useBackup', () => {
  beforeEach(async () => {
    await Promise.all([database.chapters.clear(), database.meta.clear(), database.session.clear()]);
  });

  describe('exportBackup', () => {
    it('saves a dated JSON file', async () => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 5, 10) });
      await renderBackup().exportBackup();
      vi.useRealTimers();

      const [fileName, , type] = vi.mocked(downloadFile).mock.calls.at(-1)!;
      expect(fileName).toBe('mainline-backup-2026-12-05.json');
      expect(type).toBe('application/json');
    });

    it('holds each chapter as PGN with ISO dates, the settings and the versions', async () => {
      const najdorf = await chapterRepository.create({
        name: 'Sicilian Najdorf',
        side: ETargetSide.Black,
        pgn: NAJDORF_PGN,
        drillCount: 2,
        lineKeys: ['a', 'b'],
        preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
      });
      await settingsRepository.set({ sound: false });

      const backup = JSON.parse(await exportText()) as Record<string, unknown>;

      expect(backup).toMatchObject({
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        appVersion: __APP_VERSION__,
        settings: { ...DEFAULT_SETTINGS, sound: false },
      });
      expect(backup.chapters).toEqual([
        {
          id: najdorf.id,
          name: 'Sicilian Najdorf',
          side: ETargetSide.Black,
          pgn: NAJDORF_PGN,
          createdAt: new Date(najdorf.createdAt).toISOString(),
          updatedAt: new Date(najdorf.updatedAt).toISOString(),
        },
      ]);
    });
  });

  describe('readBackup and restoreBackup', () => {
    it('restores an exported backup as it was', async () => {
      await chapterRepository.create({
        name: 'Sicilian Najdorf',
        side: ETargetSide.Black,
        pgn: NAJDORF_PGN,
        // Wrong on purpose: the backup leaves them out and the restore rebuilds them.
        drillCount: 5,
        lineKeys: ['stale'],
        preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
      });
      await settingsRepository.set({ replyDelayMs: 1200, animation: EAnimationSpeed.Fast });
      const text = await exportText();
      const source = await chapterRepository.list();
      await Promise.all([database.chapters.clear(), database.meta.clear()]);

      await renderBackup().restoreBackup(await readContent(text));

      const { chapters } = await chapterRepository.list();
      expect(chapters).toEqual([
        {
          ...source.chapters[0],
          drillCount: 2,
          lineKeys: [expect.any(String), expect.any(String)],
          // Rebuilt from the PGN: the stale one had no last move.
          preview: { fen: expect.any(String), lastMove: [expect.any(String), expect.any(String)] },
        },
      ]);
      expect(await settingsRepository.get()).toMatchObject({
        replyDelayMs: 1200,
        animation: EAnimationSpeed.Fast,
      });
    });

    it('replaces every chapter and keeps the saved session', async () => {
      await chapterRepository.create({
        name: 'Old chapter',
        side: ETargetSide.White,
        pgn: ITALIAN_PGN,
        drillCount: 1,
        lineKeys: [],
        preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
      });
      const session = { id: 'current' } as unknown as ISessionStateRecord;
      await database.session.put(session);

      const text = writeBackup({
        chapters: [{ name: 'Italian Game', side: 'white', pgn: ITALIAN_PGN }],
      });
      await renderBackup().restoreBackup(await readContent(text));

      expect(await listNames()).toEqual(['Italian Game']);
      expect(await database.session.get('current')).toEqual(session);
    });

    it('fills in missing settings, ids and dates', async () => {
      const before = Date.now();
      const content = await readContent(
        writeBackup({
          settings: { sound: false },
          chapters: [{ name: 'Italian Game', side: 'white', pgn: ITALIAN_PGN }],
        }),
      );

      expect(content.settings).toEqual({ ...DEFAULT_SETTINGS, sound: false });
      expect(content.chapters[0]?.id).toEqual(expect.any(String));
      expect(content.chapters[0]?.createdAt).toBeGreaterThanOrEqual(before);
      expect(content.chapters[0]?.updatedAt).toBe(content.chapters[0]?.createdAt);
    });

    it('gives a new id to a chapter whose id another one has', async () => {
      const content = await readContent(
        writeBackup({
          chapters: [
            { id: 'same', name: 'Italian Game', side: 'white', pgn: ITALIAN_PGN },
            { id: 'same', name: 'Sicilian Najdorf', side: 'black', pgn: NAJDORF_PGN },
          ],
        }),
      );

      expect(content.chapters[0]?.id).toBe('same');
      expect(content.chapters[1]?.id).not.toBe('same');
    });

    it('writes nothing when the content fails its schema', async () => {
      await chapterRepository.create({
        name: 'Old chapter',
        side: ETargetSide.White,
        pgn: ITALIAN_PGN,
        drillCount: 1,
        lineKeys: [],
        preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
      });
      const content = await readContent(
        writeBackup({ chapters: [{ name: 'Italian Game', side: 'white', pgn: ITALIAN_PGN }] }),
      );
      const broken = { ...content, chapters: [{ ...content.chapters[0]!, drillCount: 0 }] };

      await expect(renderBackup().restoreBackup(broken)).rejects.toMatchObject({
        code: ERepositoryErrorCode.InvalidData,
      });
      expect(await listNames()).toEqual(['Old chapter']);
    });
  });

  describe('readBackup errors', () => {
    it.each([
      ['text that is not JSON', 'not json'],
      ['JSON of another kind', JSON.stringify({ chapters: [] })],
      ['a backup without chapters', JSON.stringify({ format: BACKUP_FORMAT, version: 1 })],
    ])('refuses %s as not a backup', async (_, text) => {
      expect(await renderBackup().readBackup(text)).toEqual({
        ok: false,
        error: { code: EBackupErrorCode.NotBackup },
      });
    });

    it('refuses a backup from a newer version of the app', async () => {
      const text = writeBackup({ version: BACKUP_VERSION + 1, chapters: [] });

      expect(await renderBackup().readBackup(text)).toEqual({
        ok: false,
        error: { code: EBackupErrorCode.NewerVersion },
      });
    });

    it('names a chapter whose PGN cannot be read, and why', async () => {
      const text = writeBackup({
        chapters: [
          { name: 'Italian Game', side: 'white', pgn: ITALIAN_PGN },
          { name: 'Broken', side: 'white', pgn: '1. e4 e5 2. Ke3 *' },
        ],
      });

      expect(await renderBackup().readBackup(text)).toEqual({
        ok: false,
        error: {
          code: EBackupErrorCode.InvalidChapter,
          position: 2,
          chapterName: 'Broken',
          problem: expect.any(String),
        },
      });
    });

    it('names a chapter that fails its schema', async () => {
      const text = writeBackup({ chapters: [{ name: 'Italian Game', side: 'red', pgn: '' }] });

      expect(await renderBackup().readBackup(text)).toEqual({
        ok: false,
        error: { code: EBackupErrorCode.InvalidChapter, position: 1, chapterName: 'Italian Game' },
      });
    });

    it('refuses two chapters with the same name, compared without case', async () => {
      const text = writeBackup({
        chapters: [
          { name: 'Italian Game', side: 'white', pgn: ITALIAN_PGN },
          { name: 'italian  game', side: 'white', pgn: ITALIAN_PGN },
        ],
      });

      expect(await renderBackup().readBackup(text)).toEqual({
        ok: false,
        error: { code: EBackupErrorCode.DuplicateName, chapterName: 'italian  game' },
      });
    });
  });
});
