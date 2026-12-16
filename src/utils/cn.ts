import { extendTailwindMerge } from 'tailwind-merge';
import type { ClassNameValue } from 'tailwind-merge';

// tailwind-merge only knows Tailwind's default scales. Without the app's own sizes and shadows it
// reads `text-body` as a color and drops it next to `text-muted`. Keep these in step with the
// `--text-*` and `--shadow-*` tokens in `src/styles/app.css`.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        'h1',
        'h2',
        'h3',
        'lead',
        'body-lg',
        'body',
        'title',
        'title-sm',
        'caption',
        'label',
        'help',
        'pgn',
        'pgn-sm',
      ],
      shadow: ['menu', 'toast'],
    },
  },
});

/**
 * Joins class names and skips falsy ones. When two Tailwind classes set the same property, the
 * later one wins, so a caller's `className` overrides a component's own classes.
 */
export const cn = (...classes: ClassNameValue[]) => twMerge(...classes);
