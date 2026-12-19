import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import 'fake-indexeddb/auto';

import { MainlineDatabase } from '../database';
import { ERepositoryErrorCode } from '../errors';
import { SettingsRepository } from './settings-repository';
import { DEFAULT_SETTINGS } from './settings.schema';
import { EAnimationSpeed, type TMetaRow } from './settings.types';

let db: MainlineDatabase;
let settings: SettingsRepository;

describe('SettingsRepository', () => {
  beforeEach(() => {
    db = new MainlineDatabase(`test-${crypto.randomUUID()}`);
    settings = new SettingsRepository(db);
  });

  afterEach(async () => {
    await db.delete();
  });

  describe('get', () => {
    it('works inside a read-only transaction while it repairs the row', async () => {
      // A live query reads this way. Waiting on the repair write would end the transaction early.
      const read = db.transaction('r', db.meta, () => settings.get());

      await expect(read).resolves.toEqual(DEFAULT_SETTINGS);
    });

    it('gives the defaults and saves them on a new database', async () => {
      expect(await settings.get()).toEqual(DEFAULT_SETTINGS);
      expect((await db.meta.get('settings'))?.value).toEqual(DEFAULT_SETTINGS);
    });

    it('repairs invalid and missing fields, keeps valid ones and writes the result back', async () => {
      const stored = { sound: false, replyDelayMs: 99_999, extra: 1 };
      await db.meta.put({ key: 'settings', value: stored } as unknown as TMetaRow);

      const expected = { ...DEFAULT_SETTINGS, sound: false };
      expect(await settings.get()).toEqual(expected);
      expect((await db.meta.get('settings'))?.value).toEqual(expected);
    });
  });

  describe('set', () => {
    it('merges the patch into the saved settings', async () => {
      await settings.set({ sound: false });
      const result = await settings.set({ animation: EAnimationSpeed.Fast });

      expect(result).toEqual({
        ...DEFAULT_SETTINGS,
        sound: false,
        animation: EAnimationSpeed.Fast,
      });
      expect(await settings.get()).toEqual(result);
    });

    it('refuses an invalid value and keeps the saved settings', async () => {
      await expect(settings.set({ replyDelayMs: -1 })).rejects.toMatchObject({
        code: ERepositoryErrorCode.InvalidData,
      });
      expect(await settings.get()).toEqual(DEFAULT_SETTINGS);
    });
  });
});
