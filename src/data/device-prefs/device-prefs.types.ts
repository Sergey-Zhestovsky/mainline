import type { ESessionOrder } from '@/core/training/types';

/** The light or the dark theme. */
export enum ETheme {
  Light = 'light',
  Dark = 'dark',
}

/** How Home lists the chapters. */
export enum EHomeView {
  Table = 'table',
  Cards = 'cards',
}

/** Preferences kept on this device only; unlike the settings, they are not in the backup. */
export interface IDevicePrefs {
  /** The theme the user picked; null follows the system theme. */
  theme: ETheme | null;
  /** How Home lists the chapters. */
  homeView: EHomeView;
  /** The order last picked for a session, preset the next time one starts. */
  sessionOrder: ESessionOrder;
}
