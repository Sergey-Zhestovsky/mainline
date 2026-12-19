import { createContext, useContext } from 'react';

import type { ISettings, TSettingsPatch } from '@/data/settings/settings.types';

/** What the settings context holds: the loaded settings and the way to change them. */
export interface ISettingsContextValue {
  /** The user's settings, already loaded. */
  settings: ISettings;
  /** Saves a change to some settings; every reader then gets the new value. */
  setSettings: (patch: TSettingsPatch) => Promise<ISettings>;
}

/**
 * The settings, shared from the root by SettingsProvider. Tests and stories can provide a fixed
 * value instead.
 */
export const SettingsContext = createContext<ISettingsContextValue | null>(null);

/** Reads the settings and the way to change them. Needs a SettingsProvider higher up. */
export function useSettings(): ISettingsContextValue {
  const value = useContext(SettingsContext);
  if (!value) throw new Error('useSettings needs a SettingsProvider higher up.');
  return value;
}
