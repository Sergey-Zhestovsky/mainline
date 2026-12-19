import * as v from 'valibot';

import { EAnimationSpeed, type ISettings } from './settings.types';

/** The longest reply delay allowed, in ms. */
const REPLY_DELAY_MAX_MS = 2000;

/** The settings a new install starts with, and what a missing or invalid field reads as. */
export const DEFAULT_SETTINGS: Readonly<ISettings> = {
  sound: true,
  replyDelayMs: 500,
  animation: EAnimationSpeed.Normal,
  moveHints: true,
  comments: true,
};

const FIELDS = {
  sound: v.boolean(),
  replyDelayMs: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(REPLY_DELAY_MAX_MS)),
  animation: v.enum(EAnimationSpeed),
  moveHints: v.boolean(),
  comments: v.boolean(),
};

/** Settings that must be valid as they are: what a write is checked against. */
export const settingsSchema: v.GenericSchema<ISettings> = v.object(FIELDS);

/**
 * Settings as read back: each missing or invalid field gets its default and the valid ones are
 * kept, so a setting added later needs no migration. Unknown fields are dropped.
 */
export const storedSettingsSchema: v.GenericSchema<unknown, ISettings> = v.fallback(
  v.object({
    sound: v.fallback(FIELDS.sound, DEFAULT_SETTINGS.sound),
    replyDelayMs: v.fallback(FIELDS.replyDelayMs, DEFAULT_SETTINGS.replyDelayMs),
    animation: v.fallback(FIELDS.animation, DEFAULT_SETTINGS.animation),
    moveHints: v.fallback(FIELDS.moveHints, DEFAULT_SETTINGS.moveHints),
    comments: v.fallback(FIELDS.comments, DEFAULT_SETTINGS.comments),
  }),
  () => ({ ...DEFAULT_SETTINGS }),
);
