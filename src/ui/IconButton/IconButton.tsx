import { Button as BaseButton } from '@base-ui/react/button';
import type { ComponentProps, ReactNode } from 'react';

import { EIconButtonSize, EIconButtonVariant } from './IconButton.types';

export interface IIconButtonProps extends Omit<ComponentProps<typeof BaseButton>, 'children'> {
  /** The accessible name. An icon button has no visible label, so it is required. */
  'aria-label': string;
  /** The icon, usually one from `@/ui/icons`. */
  'children': ReactNode;
  'variant'?: EIconButtonVariant;
  'size'?: EIconButtonSize;
  'className'?: string;
}

const sizeClasses: Record<EIconButtonSize, string> = {
  [EIconButtonSize.Regular]: 'size-11',
  [EIconButtonSize.Small]: 'size-8',
};

const variantClasses: Record<EIconButtonVariant, string> = {
  [EIconButtonVariant.Plain]: '',
  [EIconButtonVariant.Outline]: 'border-2 border-border',
};

export function IconButton({
  variant = EIconButtonVariant.Plain,
  size = EIconButtonSize.Regular,
  className = '',
  ...props
}: IIconButtonProps) {
  return (
    <BaseButton
      className={`inline-flex flex-none cursor-pointer items-center justify-center rounded-full text-muted transition-[background-color,transform] duration-150 not-data-disabled:hover:bg-icon-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link not-data-disabled:active:scale-98 not-data-disabled:active:bg-icon-wash-pressed data-disabled:cursor-default data-disabled:opacity-40 ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
}
