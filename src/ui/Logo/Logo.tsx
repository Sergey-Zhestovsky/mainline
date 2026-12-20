import type { ComponentProps } from 'react';

import { cn } from '@/utils/cn';

export interface ILogoProps extends Omit<ComponentProps<'svg'>, 'children' | 'viewBox'> {
  /** Width and height in pixels. Defaults to 28. */
  size?: number;
}

/**
 * The app's mark: two rounded squares cut from a rounded tile, in the accent color. Decorative:
 * the app name beside it carries the meaning.
 *
 * The path is the one in public/mainline-icon.svg. It is drawn inline rather than loaded from
 * that file, so it takes the theme's accent color.
 */
export function Logo({ size = 28, className, ...props }: ILogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      aria-hidden="true"
      focusable="false"
      className={cn('block flex-none fill-accent', className)}
      {...props}
    >
      <path
        fillRule="evenodd"
        d="M 40 0 L 160 0 C 182.091 0 200 17.909 200 40 L 200 160 C 200 182.091 182.091 200 160 200 L 40 200 C 17.909 200 0 182.091 0 160 L 0 40 C 0 17.909 17.909 0 40 0 Z M 25 45 L 25 80 C 25 91.046 33.954 100 45 100 L 100 100 L 100 45 C 100 33.954 91.046 25 80 25 L 45 25 C 33.954 25 25 33.954 25 45 Z M 100 100 L 100 155 C 100 166.046 108.954 175 120 175 L 155 175 C 166.046 175 175 166.046 175 155 L 175 120 C 175 108.954 166.046 100 155 100 L 100 100 Z"
      />
    </svg>
  );
}
