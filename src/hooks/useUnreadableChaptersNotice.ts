import { useEffect, useRef } from 'react';

import { useToast } from '@/ui/Toast/useToast';

import { useChapters } from './useChapters';

/** Says how many stored chapters could not be read, such as "One chapter could not be read." */
const describeUnreadable = (count: number) => {
  return count === 1 ? 'One chapter could not be read.' : `${count} chapters could not be read.`;
};

/**
 * Shows a toast when stored chapters turn out to be unreadable. Such chapters are left out of
 * every list and stay in storage as they are. The toast shows when the app loads with any. It
 * shows again only when more appear, not each time the list is read again.
 *
 * Call it once, at the root, inside the ToastProvider.
 */
export function useUnreadableChaptersNotice() {
  const { unreadableCount } = useChapters();
  const toast = useToast();
  // The count already reported, so a list that is read again doesn't repeat the toast.
  const reportedCount = useRef(0);

  useEffect(() => {
    if (unreadableCount > reportedCount.current) {
      toast.show({
        tone: 'error',
        title: 'Corrupt data',
        description: describeUnreadable(unreadableCount),
      });
    }

    // Also lowered when unreadable rows go away, as after a backup restore.
    reportedCount.current = unreadableCount;
  }, [unreadableCount, toast]);
}
