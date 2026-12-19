import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useMemo, type ReactNode } from 'react';

import { settingsRepository } from '@/data/repositories';
import type { TSettingsPatch } from '@/data/settings/settings.types';
import { SettingsContext } from '@/hooks/useSettings';

export interface ISettingsProviderProps {
  /** The part of the app that reads the settings. */
  children: ReactNode;
}

/**
 * Reads the settings once for the whole app and shares them through useSettings. Renders nothing
 * until the first read, a few milliseconds at start, so no component ever sees default settings
 * in place of the user's.
 */
export function SettingsProvider({ children }: ISettingsProviderProps) {
  // Live, so a change made in another tab shows here too.
  const settings = useLiveQuery(() => settingsRepository.get(), []);
  const setSettings = useCallback((patch: TSettingsPatch) => settingsRepository.set(patch), []);

  const value = useMemo(() => {
    return settings ? { settings, setSettings } : null;
  }, [settings, setSettings]);

  if (!value) return null;
  return <SettingsContext value={value}>{children}</SettingsContext>;
}
