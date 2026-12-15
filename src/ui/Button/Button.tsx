import { Button as BaseButton } from '@base-ui/react/button';
import type { ComponentProps, ReactNode } from 'react';

import { EButtonSize, EButtonVariant } from './Button.types';

export interface IButtonProps extends ComponentProps<typeof BaseButton> {
  variant?: EButtonVariant;
  size?: EButtonSize;
  /** An icon shown before the label, usually one from `@/ui/icons`. */
  icon?: ReactNode;
  className?: string;
}

// Hover and pressed apply only to enabled buttons. Filled buttons mix in 12% and 24% of the text
// colour; outlined and text buttons get a wash.
const variantClasses: Record<EButtonVariant, string> = {
  [EButtonVariant.Primary]:
    'font-bold bg-accent text-on-accent not-data-disabled:hover:bg-[color-mix(in_srgb,var(--color-accent)_88%,var(--color-text))] not-data-disabled:active:bg-[color-mix(in_srgb,var(--color-accent)_76%,var(--color-text))]',
  [EButtonVariant.Secondary]:
    'font-semibold border-[1.5px] border-secondary-border text-text not-data-disabled:hover:bg-wash not-data-disabled:active:bg-wash-pressed',
  [EButtonVariant.Text]:
    'font-semibold text-accent not-data-disabled:hover:bg-wash not-data-disabled:active:bg-wash-pressed',
  [EButtonVariant.Danger]:
    'font-semibold border-[1.5px] border-bad text-bad-text not-data-disabled:hover:bg-bad/12 not-data-disabled:active:bg-bad/20',
  [EButtonVariant.DangerPrimary]:
    'font-bold bg-bad text-on-bad not-data-disabled:hover:bg-[color-mix(in_srgb,var(--color-bad)_88%,var(--color-text))] not-data-disabled:active:bg-[color-mix(in_srgb,var(--color-bad)_76%,var(--color-text))]',
};

const outlined = new Set([EButtonVariant.Secondary, EButtonVariant.Danger]);

// Outlined buttons lose 1.5px of vertical padding to their border, so every variant is the same height.
const paddingClasses = (variant: EButtonVariant, size: EButtonSize, hasIcon: boolean) => {
  const isOutlined = outlined.has(variant);

  if (size === EButtonSize.Small) {
    return `gap-1.5 pr-4 ${isOutlined ? 'py-[6.5px]' : 'py-2'} ${hasIcon ? 'pl-[11px]' : 'pl-4'}`;
  }

  return `gap-2 pr-6.5 ${isOutlined ? 'py-[10.5px]' : 'py-3'} ${hasIcon ? 'pl-4.5' : 'pl-6.5'}`;
};

export function Button({
  variant = EButtonVariant.Primary,
  size = EButtonSize.Regular,
  icon,
  className = '',
  children,
  ...props
}: IButtonProps) {
  const hasIcon = icon !== undefined && icon !== null;

  return (
    <BaseButton
      className={`inline-flex cursor-pointer items-center justify-center rounded-full text-body/[1.5] whitespace-nowrap no-underline transition-[background-color,transform] duration-120 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link not-data-disabled:active:scale-98 data-disabled:cursor-default data-disabled:opacity-40 [&>svg]:size-4.5 [&>svg]:flex-none ${paddingClasses(variant, size, hasIcon)} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {icon}
      {children}
    </BaseButton>
  );
}
