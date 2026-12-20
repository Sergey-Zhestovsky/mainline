import { Dexie } from 'dexie';

import type { MainlineDatabase } from '../database';
import { readRow, validateRow } from '../validate';
import { DEFAULT_SETTINGS, settingsSchema, storedSettingsSchema } from './settings.schema';
import type { ISettings, TMetaKey, TSettingsPatch } from './settings.types';

/** Stores the settings in one row of the database's meta table. */
export class SettingsRepository {
  /** The meta row that holds the settings. */
  private static readonly META_KEY = 'settings' satisfies TMetaKey;

  /** Reads a stored value, filling in defaults wherever a field is missing or invalid. */
  private static readSettings(value: unknown): ISettings {
    return readRow(storedSettingsSchema, value) ?? { ...DEFAULT_SETTINGS };
  }

  /** Tells whether the stored value holds exactly these settings, and nothing else. */
  private static isSameSettings(stored: unknown, settings: ISettings) {
    if (typeof stored !== 'object' || stored === null) return false;

    const entries = Object.entries(settings);
    const record = stored as Record<string, unknown>;

    return (
      Object.keys(record).length === entries.length &&
      entries.every(([key, value]) => record[key] === value)
    );
  }

  constructor(private readonly db: MainlineDatabase) {}

  /**
   * Reads the settings, with defaults for missing or invalid fields. A stored row that needed
   * repair is written back right after, without the read waiting for it.
   */
  async get(): Promise<ISettings> {
    return this.db.run(async () => {
      const row = await this.db.meta.get(SettingsRepository.META_KEY);
      const settings = SettingsRepository.readSettings(row?.value);

      if (!SettingsRepository.isSameSettings(row?.value, settings)) {
        // Save the fixed settings as a separate write and don't wait for it. The caller may be
        // inside a read-only transaction, which can't write and would close early if we waited. If
        // the save fails, the next read fixes the settings again.
        void Dexie.ignoreTransaction(() => {
          return this.db.meta.put({ key: SettingsRepository.META_KEY, value: settings });
        }).catch(() => undefined);
      }

      return settings;
    });
  }

  /** Changes some settings. Throws RepositoryError with InvalidData or StorageFull. */
  async set(patch: TSettingsPatch): Promise<ISettings> {
    return this.db.run(() => {
      return this.db.transaction('rw', this.db.meta, async () => {
        const row = await this.db.meta.get(SettingsRepository.META_KEY);
        const settings = validateRow(settingsSchema, {
          ...SettingsRepository.readSettings(row?.value),
          ...patch,
        });

        await this.db.meta.put({ key: SettingsRepository.META_KEY, value: settings });
        return settings;
      });
    });
  }
}
