import { useCallback, useRef, useState } from 'react';

import { IconButton } from '@/ui/IconButton/IconButton';
import { CloseIcon, SearchIcon } from '@/ui/icons/icons';
import { Input } from '@/ui/Input/Input';
import type { IInputProps } from '@/ui/Input/Input';
import { cn } from '@/utils/cn';

export interface ISearchInputProps extends Omit<
  IInputProps,
  'type' | 'mono' | 'value' | 'defaultValue' | 'onValueChange' | 'className'
> {
  /** The accessible name; a search field has no visible label. */
  'aria-label': string;
  /** The text, for a controlled field. */
  'value'?: string;
  /** The starting text, for an uncontrolled field. */
  'defaultValue'?: string;
  /** Called on every change, including a clear. */
  'onValueChange'?: (value: string) => void;
  /** The clear button's accessible name. Defaults to "Clear search". */
  'clearAriaLabel'?: string;
  /** Classes for the wrapper around the field. */
  'className'?: string;
}

/**
 * A search field with a button that clears it, shown while it has text. Other props go to the
 * `<input>`.
 */
export function SearchInput({
  value,
  defaultValue = '',
  onValueChange,
  clearAriaLabel = 'Clear search',
  className,
  ref,
  ...props
}: ISearchInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [ownValue, setOwnValue] = useState(defaultValue);
  const current = value ?? ownValue;

  // The clear button needs the input to put focus back, and the caller may want it too.
  const setRefs = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;

      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref],
  );

  const change = (next: string) => {
    setOwnValue(next);
    onValueChange?.(next);
  };

  const clear = () => {
    change('');
    inputRef.current?.focus();
  };

  return (
    <div className={cn('relative flex items-center', className)}>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
      <Input
        ref={setRefs}
        type="search"
        value={current}
        onValueChange={(next) => change(String(next))}
        className={cn(
          'pl-10.5 [&::-webkit-search-cancel-button]:appearance-none',
          current !== '' && 'pr-11',
        )}
        {...props}
      />
      {current && !props.disabled && (
        <IconButton
          icon={CloseIcon}
          size="small"
          aria-label={clearAriaLabel}
          onClick={clear}
          className="absolute top-1/2 right-1.5 -translate-y-1/2"
        />
      )}
    </div>
  );
}
