import { useLiveQuery } from 'dexie-react-hooks';

import { sessionRepository } from '@/data/repositories';
import type { TSavedSessionProgress } from '@/data/session/session.types';

/**
 * Reads how far the saved session got and keeps it up to date, for the Resume card and the start
 * warning. Returns undefined while loading, null when there is no session, and `'unreadable'`
 * when the saved data is corrupt.
 */
export function useSessionProgress(): TSavedSessionProgress | undefined {
  return useLiveQuery(() => sessionRepository.readProgress(), []);
}
