import * as v from 'valibot';

/** The longest name allowed, counted in graphemes: an emoji or an accented letter counts as one. */
export const CHAPTER_NAME_MAX_GRAPHEMES = 80;

/**
 * A chapter name as the user typed it, put in the form it is saved in (NFC-normalized and
 * trimmed) and checked: not empty, not too long, one line of text.
 */
export const chapterNameSchema = v.pipe(
  v.string(),
  v.normalize('NFC'),
  v.trim(),
  v.nonEmpty(),
  v.maxGraphemes(CHAPTER_NAME_MAX_GRAPHEMES),
  // No control characters (line breaks and tabs among them) and no Unicode line or paragraph
  // separators.
  v.regex(/^[^\p{Cc}\p{Zl}\p{Zp}]*$/u),
);

/**
 * Builds the key two chapter names are compared by: "Najdorf  Line" and "najdorf line" match.
 * The unique name index holds it. Lowercased without a locale, so the stored key doesn't change
 * with the browser's language.
 */
export const toChapterNameKey = (name: string) => {
  return name.normalize('NFC').trim().replaceAll(/\s+/g, ' ').toLowerCase();
};
