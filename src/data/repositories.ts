import { ChapterRepository } from './chapter/chapter-repository';
import { MainlineDatabase } from './database';
import { DevicePrefsRepository } from './device-prefs/device-prefs-repository';
import { SessionRepository } from './session/session-repository';
import { SettingsRepository } from './settings/settings-repository';

/** The name of the app's IndexedDB database. */
const DATABASE_NAME = 'mainline';

/** The app's database. Dexie opens it on first use. */
export const database = new MainlineDatabase(DATABASE_NAME);

export const chapterRepository = new ChapterRepository(database);
export const settingsRepository = new SettingsRepository(database);
export const sessionRepository = new SessionRepository(database);
export const devicePrefsRepository = new DevicePrefsRepository();
