import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/utils/cn';

/** A chapter's target side. The values match the side stored with each chapter. */
export type TSideChipSide = 'white' | 'black' | 'both';

export interface ISideChipProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The side to show. */
  side: TSideChipSide;
  /** Replaces the side's name, such as with "You play Black". */
  children?: ReactNode;
}

const labels: Record<TSideChipSide, string> = {
  white: 'White',
  black: 'Black',
  both: 'Both',
};

const chipClasses: Record<TSideChipSide, string> = {
  white: `border-border bg-piece-white text-piece-black dark:border-piece-white`,
  black: `border-piece-black bg-piece-black text-piece-white dark:border-border`,
  both: `border-transparent bg-chip text-text`,
};

const dotClasses: Record<TSideChipSide, string> = {
  white: `bg-piece-white border-piece-black`,
  black: `bg-piece-black border-piece-white`,
  both: `bg-[linear-gradient(90deg,var(--color-piece-white)_50%,var(--color-piece-black)_50%)] border-text`,
};

/**
 * Shows a chip naming a chapter's target side, or the given text in its colors.
 */
export function SideChip({ side, className, children, ...props }: ISideChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.75 py-1.25 text-caption whitespace-nowrap',
        chipClasses[side],
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn('size-2 flex-none rounded-full border-[1.5px]', dotClasses[side])}
      />
      {children ?? labels[side]}
    </span>
  );
}
