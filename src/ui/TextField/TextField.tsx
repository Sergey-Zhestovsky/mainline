import { Field } from '@base-ui/react/field';
import type { ReactNode } from 'react';

import { Input, Textarea } from '@/ui/Input/Input';
import { cn } from '@/utils/cn';

export interface ITextFieldProps {
  /** The visible label. */
  label: ReactNode;
  /** Help text under the field. */
  description?: ReactNode;
  /** An error message. When set, the field is marked invalid and the message replaces the help text. */
  error?: ReactNode;
  /** A multi-line field. */
  multiline?: boolean;
  /** Visible lines of text in a multi-line field. Defaults to 3. */
  rows?: number;
  /** Monospaced text. */
  mono?: boolean;
  /** The text, for a controlled field. */
  value?: string;
  /** The starting text, for an uncontrolled field. */
  defaultValue?: string;
  /** Called on every change. */
  onValueChange?: (value: string) => void;
  /** Text shown while the field is empty. */
  placeholder?: string;
  /** The name it is submitted under in a form. */
  name?: string;
  /** The input type of a single-line field. */
  type?: 'text' | 'email' | 'search' | 'url';
  /** The browser's autofill hint, such as `email`. */
  autoComplete?: string;
  /** Turns the field off. */
  disabled?: boolean;
  /** Marks the field as required. */
  required?: boolean;
  /** Classes for the wrapper around the label, field and messages. */
  className?: string;
}

/**
 * A text field with a label, help text and an error message, all linked to the field for screen
 * readers.
 */
export function TextField({
  label,
  description,
  error,
  multiline = false,
  rows,
  mono = false,
  onValueChange,
  disabled,
  name,
  className,
  ...controlProps
}: ITextFieldProps) {
  const hasError = error !== undefined && error !== null && error !== false;

  const handleValueChange = (value: string | number | readonly string[] | undefined) => {
    onValueChange?.(String(value ?? ''));
  };

  return (
    <Field.Root
      invalid={hasError}
      disabled={disabled}
      name={name}
      className={cn('flex flex-col gap-2', className)}
    >
      <Field.Label className="text-caption font-semibold text-text uppercase">{label}</Field.Label>
      {multiline ? (
        <Textarea rows={rows} mono={mono} onValueChange={handleValueChange} {...controlProps} />
      ) : (
        <Input mono={mono} onValueChange={handleValueChange} {...controlProps} />
      )}
      {hasError ? (
        <Field.Error match className="pl-1 text-caption/[1.4] text-bad-text">
          {error}
        </Field.Error>
      ) : (
        description !== undefined && (
          <Field.Description className="m-0 pl-1 text-caption/[1.4] text-muted">
            {description}
          </Field.Description>
        )
      )}
    </Field.Root>
  );
}
