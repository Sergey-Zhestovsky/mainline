import { Field } from '@base-ui/react/field';
import type { ReactNode } from 'react';

import { Input, Textarea } from '@/ui/Input/Input';

export interface ITextFieldProps {
  label: ReactNode;
  /** Help text under the field. */
  description?: ReactNode;
  /** An error message. When set, the field is marked invalid and the message replaces the help text. */
  error?: ReactNode;
  /** A multi-line field. */
  multiline?: boolean;
  /** Rows for a multi-line field. */
  rows?: number;
  /** Monospaced text. */
  mono?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  name?: string;
  type?: 'text' | 'email' | 'search' | 'url';
  autoComplete?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

/** A labelled text field with optional help text and an error message, wired up for assistive tech. */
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
  className = '',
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
      className={`flex flex-col gap-2 ${className}`}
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
