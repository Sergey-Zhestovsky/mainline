import { useCallback, useSyncExternalStore } from 'react';

import type { IDevicePrefs } from '@/data/device-prefs/device-prefs.types';
import { devicePrefsRepository } from '@/data/repositories';

/** Subscribes to preference changes. It lives outside the hook, so React keeps the subscription. */
const subscribe = (listener: () => void) => devicePrefsRepository.subscribe(listener);

/**
 * Reads one device preference, such as the theme or Home's view, and gives the function that
 * changes it. It reads synchronously, so there is no loading state. It follows changes from
 * other tabs.
 */
export function useDevicePref<K extends keyof IDevicePrefs>(
  key: K,
): [IDevicePrefs[K], (value: IDevicePrefs[K]) => void] {
  const value = useSyncExternalStore(subscribe, () => devicePrefsRepository.get()[key]);

  const setValue = useCallback(
    (next: IDevicePrefs[K]) => devicePrefsRepository.set(key, next),
    [key],
  );

  return [value, setValue];
}
