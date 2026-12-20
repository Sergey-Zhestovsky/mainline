import { cn } from '@/utils/cn';

/**
 * The look shared by `Input` and `Textarea`.
 */
export const fieldClasses = (mono: boolean) => {
  return cn(
    'box-border w-full rounded border-[1.5px] border-field-border bg-field-bg px-3.5 py-3 text-text transition-[color,background-color,border-color,opacity] duration-150 placeholder:text-muted/60 focus:border-field-border-active focus:outline-none enabled:not-focus:not-aria-invalid:not-data-invalid:hover:border-field-border-hover disabled:cursor-default disabled:opacity-40 aria-invalid:border-bad aria-invalid:focus:border-bad data-invalid:border-bad data-invalid:focus:border-bad',
    mono ? 'font-mono text-pgn' : 'font-sans text-body',
  );
};
