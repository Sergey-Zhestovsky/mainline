import { Button as BaseButton } from '@base-ui/react/button';
import type { ComponentProps } from 'react';

type ButtonVariant = 'primary' | 'secondary';

export interface IButtonProps extends ComponentProps<typeof BaseButton> {
  variant?: ButtonVariant;
  className?: string;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: `py-3 font-bold bg-accent text-on-accent not-data-disabled:hover:bg-[color-mix(in_srgb,var(--color-accent)_88%,var(--color-text))]`,
  secondary: `py-[10.5px] font-semibold border-[1.5px] border-accent dark:border-accent/55 text-text not-data-disabled:hover:bg-accent/10`,
};

export function Button({ variant = 'primary', className = '', ...props }: IButtonProps) {
  return (
    <BaseButton
      className={`inline-flex items-center justify-center gap-2 rounded-full px-6.5 text-body whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link data-disabled:opacity-40 ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
}
