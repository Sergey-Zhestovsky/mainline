import { Field } from '@base-ui/react/field';
import type { ComponentProps } from 'react';

import { fieldFrameClasses, toFieldTextClasses } from '@/ui/Input/Input.styles';
import { cn } from '@/utils/cn';

export interface ITextareaProps extends Omit<
  ComponentProps<typeof Field.Control>,
  'render' | 'className'
> {
  /** Visible lines of text. Defaults to 3. */
  rows?: number;
  /** Monospaced text. */
  mono?: boolean;
  /** Classes added to the box around the textarea. */
  className?: string;
}

/**
 * Renders a multi-line text field. Inside a Base UI `Field` it is that field's control. A box
 * around it draws the border, so the scrollbar stays inside the rounded corners.
 */
export function Textarea({ rows = 3, mono = false, className, ...props }: ITextareaProps) {
  return (
    <div className={cn(fieldFrameClasses, className)}>
      <Field.Control
        render={<textarea rows={rows} />}
        className={cn(
          toFieldTextClasses(mono),
          'block w-full resize-y border-0 bg-transparent outline-none',
        )}
        {...props}
      />
    </div>
  );
}
