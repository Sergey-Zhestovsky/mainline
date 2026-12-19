import * as v from 'valibot';

import { ESessionOrder } from '@/core/training/types';

import { EHomeView, ETheme, type IDevicePrefs } from './device-prefs.types';

/** What a new device starts with, and what a missing or invalid field reads as. */
export const DEFAULT_DEVICE_PREFS: Readonly<IDevicePrefs> = {
  theme: null,
  homeView: EHomeView.Table,
  sessionOrder: ESessionOrder.Sequence,
};

/** The stored preferences, each invalid or missing field replaced with its default. */
export const storedDevicePrefsSchema = v.fallback(
  v.object({
    theme: v.fallback(v.nullable(v.enum(ETheme)), DEFAULT_DEVICE_PREFS.theme),
    homeView: v.fallback(v.enum(EHomeView), DEFAULT_DEVICE_PREFS.homeView),
    sessionOrder: v.fallback(v.enum(ESessionOrder), DEFAULT_DEVICE_PREFS.sessionOrder),
  }),
  () => ({ ...DEFAULT_DEVICE_PREFS }),
);
