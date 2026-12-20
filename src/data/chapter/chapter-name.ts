import * as v from 'valibot';

/** The longest name allowed, in graphemes. An emoji or an accented letter counts as one. */
export const CHAPTER_NAME_MAX_GRAPHEMES = 80;

/**
 * A chapter name as the user typed it. It is NFC-normalized and trimmed for saving, then checked
 * to be one line of text that is not empty or too long.
 */
export const chapterNameSchema = v.pipe(
  v.string(),
  v.normalize('NFC'),
  v.trim(),
  v.nonEmpty(),
  v.maxGraphemes(CHAPTER_NAME_MAX_GRAPHEMES),
  // Bans control characters, such as line breaks and tabs, and Unicode line and paragraph
  // separators.
  v.regex(/^[^\p{Cc}\p{Zl}\p{Zp}]*$/u),
);

/**
 * Builds the key chapter names are compared by, so "Najdorf  Line" and "najdorf line" match. The
 * unique name index holds it. It lowercases without a locale, so the key doesn't change with the
 * browser's language.
 */
export const toChapterNameKey = (name: string) => {
  return name.normalize('NFC').trim().replaceAll(/\s+/g, ' ').toLowerCase();
};
