import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { useState } from 'react';
import type { ReactNode } from 'react';

export interface ISegmentedOption<TValue extends string> {
  value: TValue;
  label: ReactNode;
}

export interface ISegmentedControlProps<TValue extends string> {
  'options': readonly ISegmentedOption<TValue>[];
  /** The selected value. Leave it out, with `defaultValue`, for an uncontrolled control. */
  'value'?: TValue;
  'defaultValue'?: TValue;
  'onValueChange'?: (value: TValue) => void;
  'disabled'?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'className'?: string;
}

// A row of pill buttons in a sunken track; exactly one is selected and takes the accent color.
// Arrow keys move between options.
export function SegmentedControl<TValue extends string>({
  options,
  value,
  defaultValue,
  onValueChange,
  disabled,
  className = '',
  ...aria
}: ISegmentedControlProps<TValue>) {
  const [ownValue, setOwnValue] = useState(defaultValue ?? options[0]?.value);
  const selected = value ?? ownValue;

  const handleChange = (groupValue: string[]) => {
    // Selecting the pressed option again would empty the group: one option always stays selected.
    const next = groupValue[0] as TValue | undefined;
    if (next === undefined || next === selected) return;
    setOwnValue(next);
    onValueChange?.(next);
  };

  return (
    <ToggleGroup
      value={selected === undefined ? [] : [selected]}
      onValueChange={handleChange}
      disabled={disabled}
      className={`inline-flex gap-1.5 rounded-full bg-seg-bg p-1.5 data-disabled:opacity-40 ${className}`}
      {...aria}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          className="cursor-pointer rounded-full px-4 py-1.5 text-body/[1.5] font-semibold whitespace-nowrap text-text transition-colors duration-150 not-data-disabled:not-data-pressed:hover:bg-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link data-disabled:cursor-default data-pressed:bg-accent data-pressed:text-on-accent"
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
