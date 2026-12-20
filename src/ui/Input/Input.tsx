import { Input as BaseInput } from '@base-ui/react/input';
import type { ComponentProps } from 'react';

import { cn } from '@/utils/cn';

import { fieldClasses } from './Input.styles';

export interface IInputProps extends Omit<ComponentProps<typeof BaseInput>, 'className'> {
  /** Monospaced text. */
  mono?: boolean;
  /** Classes added to the field's own. */
  className?: string;
}

/**
 * Renders a single-line text field. Inside a Base UI `Field` it is that field's control.
 */
export function Input({ mono = false, className, ...props }: IInputProps) {
  return <BaseInput className={cn(fieldClasses(mono), className)} {...props} />;
}
