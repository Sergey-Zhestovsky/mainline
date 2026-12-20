import type { TChapterRestore } from './chapter/chapter.types';
import { requestPersistentStorage } from './persistent-storage';
import { chapterRepository, database, settingsRepository } from './repositories';
import type { ISettings } from './settings/settings.types';

/**
 * Replaces every chapter and the settings in one transaction, as a backup restore does: all of it
 * is written or none. The saved session is kept. Once it is written, asks the browser to keep the
 * site's storage if there are chapters. Throws RepositoryError: InvalidData, StorageFull.
 */
export const replaceAllData = async (
  chapters: readonly TChapterRestore[],
  settings: ISettings,
): Promise<void> => {
  await database.run(() => {
    return database.transaction('rw', database.chapters, database.meta, async () => {
      await chapterRepository.replaceAll(chapters);
      await settingsRepository.set(settings);
    });
  });

  // Asked only after the commit, so a failed restore never asks. Not awaited: the browser's
  // answer changes nothing for the caller.
  if (chapters.length > 0) void requestPersistentStorage();
};
