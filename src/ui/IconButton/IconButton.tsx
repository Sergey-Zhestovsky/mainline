import { Button as BaseButton } from '@base-ui/react/button';
import type { ComponentProps, ComponentType } from 'react';

import type { IIconProps } from '@/ui/icons/icons';

import { EIconButtonSize, EIconButtonVariant } from './IconButton.types';

export interface IIconButtonProps extends Omit<ComponentProps<typeof BaseButton>, 'children'> {
  /** The accessible name. An icon button has no visible label, so it is required. */
  'aria-label': string;
  /** The icon, such as `TrashIcon`. The button sets its size. */
  'icon': ComponentType<IIconProps>;
  /** `Outline` adds a border. Defaults to `Plain`. */
  'variant'?: EIconButtonVariant;
  /** The button's size. Defaults to `Regular`. */
  'size'?: EIconButtonSize;
  /** Classes added to the button's own. */
  'className'?: string;
}

const sizeClasses: Record<EIconButtonSize, string> = {
  [EIconButtonSize.Regular]: 'size-11',
  [EIconButtonSize.Small]: 'size-8',
};

const iconSizes: Record<EIconButtonSize, number> = {
  [EIconButtonSize.Regular]: 18,
  [EIconButtonSize.Small]: 16,
};

const variantClasses: Record<EIconButtonVariant, string> = {
  [EIconButtonVariant.Plain]: '',
  [EIconButtonVariant.Outline]: 'border-2 border-border',
};

/**
 * A button that shows only an icon.
 */
export function IconButton({
  variant = EIconButtonVariant.Plain,
  size = EIconButtonSize.Regular,
  icon: Icon,
  className = '',
  ...props
}: IIconButtonProps) {
  return (
    <BaseButton
      className={`inline-flex flex-none cursor-pointer items-center justify-center rounded-full text-muted transition-[background-color,scale] duration-150 not-data-disabled:hover:bg-icon-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link data-disabled:cursor-default data-disabled:opacity-40 not-data-disabled:pressed:scale-98 not-data-disabled:pressed:bg-icon-wash-pressed ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      <Icon size={iconSizes[size]} />
    </BaseButton>
  );
}
