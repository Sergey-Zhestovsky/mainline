import { useEffect } from 'react';

import { sessionRepository } from '@/data/repositories';
import { useToast } from '@/ui/Toast/useToast';

import { useSessionProgress } from './useSessionProgress';

/** The toast for a saved session that could not be read and was deleted. */
const DISCARDED_TOAST = {
  tone: 'warning',
  title: 'Corrupt data',
  description: 'Your saved session could not be restored.',
} as const;

/**
 * Shows a toast whenever the saved session turns out to be corrupt and gets deleted, wherever
 * that happens. Also deletes it as soon as any page sees it is unreadable.
 *
 * Call it once, at the root, inside the ToastProvider.
 */
export function useSessionDiscardNotice() {
  const progress = useSessionProgress();
  const toast = useToast();

  useEffect(() => {
    return sessionRepository.onDiscard(() => toast.show(DISCARDED_TOAST));
  }, [toast]);

  useEffect(() => {
    // load() deletes an unreadable session, and onDiscard above shows the toast.
    if (progress === 'unreadable') void sessionRepository.load();
  }, [progress]);
}
