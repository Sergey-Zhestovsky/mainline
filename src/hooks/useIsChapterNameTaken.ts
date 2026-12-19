import { useLiveQuery } from 'dexie-react-hooks';

import { chapterRepository } from '@/data/repositories';

/**
 * Checks whether another chapter already has this name. Pass `exceptId` when editing, so the
 * chapter's own name doesn't count.
 *
 * Returns undefined only before the first answer. While a new name is being checked, it keeps
 * the previous answer.
 */
export function useIsChapterNameTaken(name: string, exceptId?: string): boolean | undefined {
  return useLiveQuery(() => chapterRepository.isNameTaken(name, exceptId), [name, exceptId]);
}
