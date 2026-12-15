import { Button as BaseButton } from '@base-ui/react/button';
import type { ComponentProps, ReactNode } from 'react';

import { EButtonSize, EButtonTone, EButtonVariant } from './Button.types';

export interface IButtonProps extends ComponentProps<typeof BaseButton> {
  variant?: EButtonVariant;
  tone?: EButtonTone;
  size?: EButtonSize;
  /** An icon shown before the label, usually one from `@/ui/icons`. */
  icon?: ReactNode;
  className?: string;
}

const variantClasses: Record<EButtonVariant, string> = {
  [EButtonVariant.Primary]: 'font-bold',
  [EButtonVariant.Secondary]: 'font-semibold border-2',
  [EButtonVariant.Text]: 'font-semibold',
};

const toneClasses: Record<EButtonVariant, Record<EButtonTone, string>> = {
  [EButtonVariant.Primary]: {
    [EButtonTone.Default]: `bg-accent text-on-accent not-data-disabled:hover:bg-[color-mix(in_srgb,var(--color-accent)_80%,var(--color-text))] not-data-disabled:active:bg-[color-mix(in_srgb,var(--color-accent)_70%,var(--color-text))]`,
    [EButtonTone.Danger]: `bg-bad text-on-bad not-data-disabled:hover:bg-[color-mix(in_srgb,var(--color-bad)_90%,var(--color-text))] not-data-disabled:active:bg-[color-mix(in_srgb,var(--color-bad)_80%,var(--color-text))]`,
  },
  [EButtonVariant.Secondary]: {
    [EButtonTone.Default]: `border-secondary-border text-text not-data-disabled:hover:bg-wash not-data-disabled:active:bg-wash-pressed`,
    [EButtonTone.Danger]: `border-bad text-bad-text not-data-disabled:hover:bg-bad/12 not-data-disabled:active:bg-bad/20`,
  },
  [EButtonVariant.Text]: {
    [EButtonTone.Default]: `text-accent not-data-disabled:hover:bg-wash not-data-disabled:active:bg-wash-pressed`,
    [EButtonTone.Danger]: `text-bad-text not-data-disabled:hover:bg-bad/12 not-data-disabled:active:bg-bad/20`,
  },
};

// Outlined buttons lose 2px of padding on every side to their border, so every variant has the
// same height and width.
const paddingClasses = (variant: EButtonVariant, size: EButtonSize, hasIcon: boolean) => {
  const isOutlined = variant === EButtonVariant.Secondary;

  if (size === EButtonSize.Small) {
    if (isOutlined) return `gap-1.5 py-1.5 pr-3.5 ${hasIcon ? 'pl-[9px]' : 'pl-3.5'}`;
    return `gap-1.5 py-2 pr-4 ${hasIcon ? 'pl-[11px]' : 'pl-4'}`;
  }

  if (isOutlined) return `gap-2 py-2.5 pr-6 ${hasIcon ? 'pl-4' : 'pl-6'}`;
  return `gap-2 py-3 pr-6.5 ${hasIcon ? 'pl-4.5' : 'pl-6.5'}`;
};

export function Button({
  variant = EButtonVariant.Primary,
  tone = EButtonTone.Default,
  size = EButtonSize.Regular,
  icon,
  className = '',
  children,
  ...props
}: IButtonProps) {
  const hasIcon = icon !== undefined && icon !== null;

  return (
    <BaseButton
      className={`inline-flex cursor-pointer items-center justify-center rounded-full text-body/[1.5] whitespace-nowrap no-underline transition-[background-color,scale] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link not-data-disabled:active:scale-95 data-disabled:cursor-default data-disabled:opacity-40 [&>svg]:size-4.5 [&>svg]:flex-none ${paddingClasses(variant, size, hasIcon)} ${variantClasses[variant]} ${toneClasses[variant][tone]} ${className}`}
      {...props}
    >
      {icon}
      {children}
    </BaseButton>
  );
}
