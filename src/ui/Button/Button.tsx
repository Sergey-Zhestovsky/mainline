import { Button as BaseButton } from '@base-ui/react/button';
import type { ComponentProps, ComponentType } from 'react';

import type { IIconProps } from '@/ui/icons/icons';
import { cn } from '@/utils/cn';

export type TButtonVariant = 'primary' | 'secondary' | 'text';

export type TButtonTone = 'default' | 'danger';

export type TButtonSize = 'regular' | 'small' | 'large';

export interface IButtonProps extends Omit<ComponentProps<typeof BaseButton>, 'className'> {
  /** How much the button stands out. Defaults to `'primary'`. */
  variant?: TButtonVariant;
  /** `'danger'` for a destructive action. Defaults to `'default'`. */
  tone?: TButtonTone;
  /** The button's size. Defaults to `'regular'`. */
  size?: TButtonSize;
  /** An icon before the label, such as `PlayIcon`. The button sets its size. */
  icon?: ComponentType<IIconProps>;
  /** Classes added to the button's own. */
  className?: string;
}

const iconSizes: Record<TButtonSize, number> = {
  small: 16,
  regular: 18,
  large: 20,
};

const textClasses: Record<TButtonSize, string> = {
  small: `text-body/[1.5]`,
  regular: `text-body/[1.5]`,
  large: `text-body-lg/[1.5]`,
};

const variantClasses: Record<TButtonVariant, string> = {
  primary: `font-bold`,
  secondary: `font-semibold border-[1.5px]`,
  text: `font-semibold`,
};

const toneClasses: Record<TButtonVariant, Record<TButtonTone, string>> = {
  primary: {
    default: `bg-accent text-on-accent not-data-disabled:hover:bg-accent-hover not-data-disabled:pressed:bg-accent-pressed`,
    danger: `bg-bad text-on-bad not-data-disabled:hover:bg-bad-hover not-data-disabled:pressed:bg-bad-pressed`,
  },
  secondary: {
    default: `border-secondary-border text-text not-data-disabled:hover:bg-wash not-data-disabled:pressed:bg-wash-pressed`,
    danger: `border-bad text-bad-text not-data-disabled:hover:bg-bad/12 not-data-disabled:pressed:bg-bad/20`,
  },
  text: {
    default: `text-accent not-data-disabled:hover:bg-wash not-data-disabled:pressed:bg-wash-pressed`,
    danger: `text-bad-text not-data-disabled:hover:bg-bad/12 not-data-disabled:pressed:bg-bad/20`,
  },
};

// Outlined buttons lose 1.5px of padding on every side to their border, so every variant has the
// same height and width.
const paddingClasses = (variant: TButtonVariant, size: TButtonSize, hasIcon: boolean) => {
  const isOutlined = variant === 'secondary';

  if (size === 'small') {
    if (isOutlined) {
      return `gap-1.5 py-[6.5px] pr-[14.5px] ${hasIcon ? 'pl-[9.5px]' : 'pl-[14.5px]'}`;
    }

    return `gap-1.5 py-2 pr-4 ${hasIcon ? 'pl-[11px]' : 'pl-4'}`;
  }

  if (size === 'large') {
    if (isOutlined) {
      return `gap-2.5 py-[14.5px] pr-[30.5px] ${hasIcon ? 'pl-[22.5px]' : 'pl-[30.5px]'}`;
    }

    return `gap-2.5 py-4 pr-8 ${hasIcon ? 'pl-6' : 'pl-8'}`;
  }

  if (isOutlined) return `gap-2 py-[10.5px] pr-[24.5px] ${hasIcon ? 'pl-[16.5px]' : 'pl-[24.5px]'}`;
  return `gap-2 py-3 pr-6.5 ${hasIcon ? 'pl-4.5' : 'pl-6.5'}`;
};

/**
 * Renders a button for an action. It doesn't submit a form unless given `type="submit"`.
 */
export function Button({
  variant = 'primary',
  tone = 'default',
  size = 'regular',
  icon: Icon,
  className,
  children,
  ...props
}: IButtonProps) {
  const hasIcon = Icon !== undefined;

  return (
    <BaseButton
      className={cn(
        'inline-flex cursor-pointer items-center justify-center rounded-full whitespace-nowrap no-underline transition-[background-color,opacity,scale] duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link data-disabled:cursor-default data-disabled:opacity-40 motion-reduce:transition-none not-data-disabled:pressed:scale-98',
        textClasses[size],
        paddingClasses(variant, size, hasIcon),
        variantClasses[variant],
        toneClasses[variant][tone],
        className,
      )}
      {...props}
    >
      {Icon && <Icon size={iconSizes[size]} className="flex-none" />}
      {children}
    </BaseButton>
  );
}
