import type { TChapterRestore } from './chapter/chapter.types';
import { requestPersistentStorage } from './persistent-storage';
import { chapterRepository, database, settingsRepository } from './repositories';
import type { ISettings } from './settings/settings.types';

/**
 * Replaces all chapters and the settings in one transaction, so either all of it is written or
 * none. The saved session is kept. If there are chapters, it then asks the browser to keep the
 * site's storage. Throws RepositoryError with InvalidData or StorageFull.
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

  // Asked only after the commit, so a failed restore never asks. Not awaited, since the answer
  // changes nothing for the caller.
  if (chapters.length > 0) void requestPersistentStorage();
};
