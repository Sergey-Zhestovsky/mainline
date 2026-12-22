import { useEffect, useRef } from 'react';

import type { IAttempt } from '@/core/training/types';
import { playSounds, preloadSounds } from '@/utils/sounds';

import { pickBoardSounds } from './board-sounds';

/**
 * Plays the board's sounds as the attempt changes. The attempt shown first makes no sound, so
 * opening or resuming a session is quiet.
 */
export function useBoardSounds(attempt: IAttempt, isEnabled: boolean) {
  const prevRef = useRef(attempt);

  useEffect(() => {
    if (isEnabled) preloadSounds();
  }, [isEnabled]);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = attempt;
    if (!isEnabled || prev === attempt) return;
    void playSounds(pickBoardSounds(prev, attempt));
  }, [attempt, isEnabled]);
}
