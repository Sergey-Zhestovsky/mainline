import { Field } from '@base-ui/react/field';
import { Input as BaseInput } from '@base-ui/react/input';
import type { ComponentProps } from 'react';

import { cn } from '@/utils/cn';

export interface IInputProps extends Omit<ComponentProps<typeof BaseInput>, 'className'> {
  /** Monospaced text. */
  mono?: boolean;
  /** Classes added to the field's own. */
  className?: string;
}

// Shared by Input and Textarea.
const fieldClasses = (mono: boolean) => {
  return cn(
    'box-border w-full rounded border-[1.5px] border-field-border bg-field-bg px-3.5 py-3 text-text transition-colors duration-150 placeholder:text-muted/60 focus:border-field-border-active focus:outline-none enabled:not-focus:not-aria-invalid:not-data-invalid:hover:border-field-border-hover disabled:cursor-default disabled:opacity-40 aria-invalid:border-bad aria-invalid:focus:border-bad data-invalid:border-bad data-invalid:focus:border-bad',
    mono ? 'font-mono text-body/[1.5]' : 'font-sans text-body',
  );
};

/**
 * A single-line text field. Inside a Base UI `Field` it is that field's control.
 */
export function Input({ mono = false, className, ...props }: IInputProps) {
  return <BaseInput className={cn(fieldClasses(mono), className)} {...props} />;
}

export interface ITextareaProps extends Omit<
  ComponentProps<typeof Field.Control>,
  'render' | 'className'
> {
  /** Visible lines of text. Defaults to 3. */
  rows?: number;
  /** Monospaced text. */
  mono?: boolean;
  /** Classes added to the field's own. */
  className?: string;
}

/**
 * A multi-line text field. Inside a Base UI `Field` it is that field's control.
 */
export function Textarea({ rows = 3, mono = false, className, ...props }: ITextareaProps) {
  return (
    <Field.Control
      render={<textarea rows={rows} />}
      className={cn(fieldClasses(mono), 'resize-y', className)}
      {...props}
    />
  );
}
