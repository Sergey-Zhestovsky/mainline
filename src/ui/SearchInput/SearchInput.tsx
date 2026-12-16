import { useRef, useState } from 'react';

import { IconButton } from '@/ui/IconButton/IconButton';
import { EIconButtonSize } from '@/ui/IconButton/IconButton.types';
import { CloseIcon, SearchIcon } from '@/ui/icons/icons';
import { Input } from '@/ui/Input/Input';

export interface ISearchInputProps {
  /** The accessible name; a search field has no visible label. */
  'aria-label': string;
  /** The text, for a controlled field. */
  'value'?: string;
  /** The starting text, for an uncontrolled field. */
  'defaultValue'?: string;
  /** Called on every change, including a clear. */
  'onValueChange'?: (value: string) => void;
  /** Text shown while the field is empty. */
  'placeholder'?: string;
  /** The clear button's accessible name. Defaults to "Clear search". */
  'clearLabel'?: string;
  /** Turns the field off and hides the clear button. */
  'disabled'?: boolean;
  /** Classes for the wrapper around the field. */
  'className'?: string;
}

/**
 * A search field with a button that clears it, shown while it has text.
 */
export function SearchInput({
  value,
  defaultValue = '',
  onValueChange,
  clearLabel = 'Clear search',
  className = '',
  ...props
}: ISearchInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [ownValue, setOwnValue] = useState(defaultValue);
  const current = value ?? ownValue;

  const change = (next: string) => {
    setOwnValue(next);
    onValueChange?.(next);
  };

  const clear = () => {
    change('');
    inputRef.current?.focus();
  };

  return (
    <div className={`relative flex items-center ${className}`}>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
      <Input
        ref={inputRef}
        type="search"
        value={current}
        onValueChange={(next) => change(String(next))}
        className={`pl-10.5 [&::-webkit-search-cancel-button]:appearance-none ${current ? 'pr-11' : ''}`}
        {...props}
      />
      {current && !props.disabled && (
        <IconButton
          icon={CloseIcon}
          size={EIconButtonSize.Small}
          aria-label={clearLabel}
          onClick={clear}
          className="absolute top-1/2 right-1.5 -translate-y-1/2"
        />
      )}
    </div>
  );
}
