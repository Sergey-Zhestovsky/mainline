import { Field } from '@base-ui/react/field';
import type { ComponentProps } from 'react';

import { fieldClasses } from '@/ui/Input/Input.styles';
import { cn } from '@/utils/cn';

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
 * Renders a multi-line text field. Inside a Base UI `Field` it is that field's control.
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
