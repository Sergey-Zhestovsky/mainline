import type { TChapterRestore } from './chapter/chapter.types';
import { chapterRepository, database, settingsRepository } from './repositories';
import type { ISettings } from './settings/settings.types';

/**
 * Replaces every chapter and the settings in one transaction, as a backup restore does: all of it
 * is written or none. The saved session is kept. Throws RepositoryError: InvalidData, StorageFull.
 */
export const replaceAllData = async (
  chapters: readonly TChapterRestore[],
  settings: ISettings,
): Promise<void> => {
  return database.run(() => {
    return database.transaction('rw', database.chapters, database.meta, async () => {
      await chapterRepository.replaceAll(chapters);
      await settingsRepository.set(settings);
    });
  });
};
