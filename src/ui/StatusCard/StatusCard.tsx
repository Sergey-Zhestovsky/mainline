import type { ComponentProps, ComponentType, ReactNode } from 'react';

import { Card } from '@/ui/Card/Card';
import type { IIconProps } from '@/ui/icons/icons';
import { cn } from '@/utils/cn';

export type TStatusCardTone = 'neutral' | 'error';

export type TStatusCardSize = 'regular' | 'small';

export interface IStatusCardProps extends Omit<
  ComponentProps<typeof Card>,
  'title' | 'flush' | 'render'
> {
  /** The icon in the circle on top, such as `SearchOffIcon`. The card sets its size. */
  icon: ComponentType<IIconProps>;
  /** Colors the circle. Use `'error'` for a failure. Defaults to `'neutral'`. */
  tone?: TStatusCardTone;
  /** Sets the size of the icon, the title and the card's spacing. Defaults to `'regular'`. */
  size?: TStatusCardSize;
  /** The heading under the icon. */
  title: ReactNode;
  /** The heading's level: 1 for a whole page, 2 for a part of one. Defaults to 2. */
  headingLevel?: 1 | 2;
  /** What goes under the title, such as text and buttons. Each child sets its own look. */
  children?: ReactNode;
}

const toneClasses: Record<TStatusCardTone, string> = {
  neutral: `bg-chip text-muted`,
  error: `bg-bad-tint text-bad-text`,
};

const spacingClasses: Record<TStatusCardSize, string> = {
  regular: `gap-5 py-16`,
  small: `gap-4 py-14`,
};

const circleClasses: Record<TStatusCardSize, string> = {
  regular: `size-18`,
  small: `size-16`,
};

const iconSizes: Record<TStatusCardSize, number> = {
  regular: 34,
  small: 30,
};

const titleClasses: Record<TStatusCardSize, string> = {
  regular: `text-h2`,
  small: `text-h3`,
};

/**
 * Shows a centered card that says what state a page or part of it is in. It has an icon in a
 * circle, a title, and what the caller puts under it.
 */
export function StatusCard({
  icon: Icon,
  tone = 'neutral',
  size = 'regular',
  title,
  headingLevel = 2,
  children,
  className,
  ...props
}: IStatusCardProps) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';

  return (
    <Card
      className={cn(
        'flex flex-col items-center px-12 text-center',
        spacingClasses[size],
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'flex items-center justify-center rounded-full',
          circleClasses[size],
          toneClasses[tone],
        )}
      >
        <Icon size={iconSizes[size]} />
      </span>
      <Heading className={cn('font-serif', titleClasses[size])}>{title}</Heading>
      {children}
    </Card>
  );
}
