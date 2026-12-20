import { Button as BaseButton } from '@base-ui/react/button';
import type { ComponentProps, ComponentType } from 'react';

import type { IIconProps } from '@/ui/icons/icons';
import { cn } from '@/utils/cn';

export type TIconButtonVariant = 'plain' | 'outline';

export type TIconButtonSize = 'regular' | 'small';

export interface IIconButtonProps extends Omit<
  ComponentProps<typeof BaseButton>,
  'children' | 'className'
> {
  /** The accessible name. An icon button has no visible label, so it is required. */
  'aria-label': string;
  /** The icon, such as `TrashIcon`. The button sets its size. */
  'icon': ComponentType<IIconProps>;
  /** `'outline'` adds a border. Defaults to `'plain'`. */
  'variant'?: TIconButtonVariant;
  /** The button's size. Defaults to `'regular'`. */
  'size'?: TIconButtonSize;
  /** Classes added to the button's own. */
  'className'?: string;
}

const sizeClasses: Record<TIconButtonSize, string> = {
  regular: `size-11`,
  small: `size-8`,
};

const iconSizes: Record<TIconButtonSize, number> = {
  regular: 18,
  small: 16,
};

const variantClasses: Record<TIconButtonVariant, string> = {
  plain: ``,
  outline: `border-[1.5px] border-border`,
};

/**
 * Renders a button that shows only an icon.
 */
export function IconButton({
  variant = 'plain',
  size = 'regular',
  icon: Icon,
  className,
  ...props
}: IIconButtonProps) {
  return (
    <BaseButton
      className={cn(
        'inline-flex flex-none cursor-pointer items-center justify-center rounded-full text-muted transition-[background-color,opacity,scale] duration-150 not-data-disabled:hover:bg-icon-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link data-disabled:cursor-default data-disabled:opacity-40 motion-reduce:transition-none not-data-disabled:pressed:scale-98 not-data-disabled:pressed:bg-icon-wash-pressed',
        sizeClasses[size],
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      <Icon size={iconSizes[size]} />
    </BaseButton>
  );
}
