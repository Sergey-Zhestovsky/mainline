import { cn } from '@/utils/cn';

/** The box shared by `Input` and `Textarea`: border, corners and background. */
const FRAME_CLASSES =
  'box-border w-full rounded border-[1.5px] border-field-border bg-field-bg transition-[color,background-color,border-color,opacity] duration-150';

/** Converts the mono flag into the text classes shared by `Input` and `Textarea`. */
export const toFieldTextClasses = (mono: boolean) => {
  return cn(
    'px-3.5 py-3 text-text placeholder:text-muted/60 disabled:cursor-default',
    mono ? 'font-mono text-pgn' : 'font-sans text-body',
  );
};

/**
 * The look of `Input`, which is its own frame, so its states come from the element itself.
 */
export const fieldClasses = (mono: boolean) => {
  return cn(
    FRAME_CLASSES,
    toFieldTextClasses(mono),
    'focus:border-field-border-active focus:outline-none enabled:not-focus:not-aria-invalid:not-data-invalid:hover:border-field-border-hover disabled:opacity-40 aria-invalid:border-bad aria-invalid:focus:border-bad data-invalid:border-bad data-invalid:focus:border-bad',
  );
};

/**
 * The look of the box around `Textarea`. Its states come from the textarea inside, and it clips
 * the textarea's scrollbar to its rounded corners.
 */
export const fieldFrameClasses = cn(
  FRAME_CLASSES,
  'overflow-hidden focus-within:border-field-border-active has-[:disabled]:opacity-40 has-[[aria-invalid=true]]:border-bad has-[[data-invalid]]:border-bad [&:not(:has(:focus,:disabled,[aria-invalid=true],[data-invalid])):hover]:border-field-border-hover',
);
