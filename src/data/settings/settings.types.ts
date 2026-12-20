/** How fast pieces move on the board. */
export enum EAnimationSpeed {
  Off = 'off',
  Normal = 'normal',
  Fast = 'fast',
}

/** The user's settings. They are saved with the data and travel in the backup. */
export interface ISettings {
  /** Play move sounds. */
  sound: boolean;
  /** How long the app waits before it plays its move, in ms. From 0 to 2000. */
  replyDelayMs: number;
  /** How fast pieces move on the board. */
  animation: EAnimationSpeed;
  /** Show legal-move dots. */
  moveHints: boolean;
  /** Show the PGN's comments while training. */
  comments: boolean;
}

/** A change to some of the settings. */
export type TSettingsPatch = Partial<ISettings>;

/** The meta table's keys and the type of value each one holds. */
export interface IMetaValues {
  settings: ISettings;
}

export type TMetaKey = keyof IMetaValues;

/**
 * One row of the meta table. The value is typed by its key, but it's read back as unknown data,
 * so always validate it before use.
 */
export type TMetaRow = { [K in TMetaKey]: { key: K; value: IMetaValues[K] } }[TMetaKey];
