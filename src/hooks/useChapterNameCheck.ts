import { useLiveQuery } from 'dexie-react-hooks';
import * as v from 'valibot';

import { CHAPTER_NAME_MAX_GRAPHEMES, chapterNameSchema } from '@/data/chapter/chapter-name';
import { chapterRepository } from '@/data/repositories';

/** What useChapterNameCheck finds about a chapter name. */
export interface IChapterNameCheck {
  /** Why the name can't be saved, ready to show under the field. Null when it can, or is empty. */
  issue: string | null;
  /** True when the name can be saved: not empty, not taken, and checked against the saved names. */
  isValid: boolean;
}

/** Explains why a chapter name can't be saved. Returns null when it can, or when it is empty. */
const describeChapterNameIssue = (name: string, isTaken: boolean | undefined) => {
  if (isTaken) return 'Name already exists. Pick another name.';

  const issue = v.safeParse(chapterNameSchema, name).issues?.[0];

  switch (issue?.type) {
    case 'max_graphemes': {
      return `Name is too long. Use at most ${CHAPTER_NAME_MAX_GRAPHEMES} characters.`;
    }

    case 'regex': {
      return 'Name must be one line of text.';
    }

    default: {
      return null;
    }
  }
};

/**
 * Checks a chapter name as the user types it: its length and characters, and whether another
 * chapter has it, ignoring case and spacing. Pass `exceptId` when renaming, so the chapter's own
 * name doesn't count. The name stays invalid until the saved names have been checked; while a
 * new name is checked, the previous answer stays.
 */
export function useChapterNameCheck(name: string, exceptId?: string): IChapterNameCheck {
  const isTaken = useLiveQuery(
    () => chapterRepository.isNameTaken(name, exceptId),
    [name, exceptId],
  );

  const issue = describeChapterNameIssue(name, isTaken);

  return { issue, isValid: name.trim() !== '' && isTaken === false && !issue };
}
