import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { useState } from 'react';
import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

export interface ISegmentedOption<TValue extends string> {
  /** The value reported when it is selected. */
  value: TValue;
  /** The text on the option. */
  label: ReactNode;
}

export interface ISegmentedControlProps<TValue extends string> {
  /** The choices, in display order. */
  'options': readonly ISegmentedOption<TValue>[];
  /** The selected value, for a controlled control. */
  'value'?: TValue;
  /** The value selected at first, for an uncontrolled control. Defaults to the first option. */
  'defaultValue'?: TValue;
  /** Called when another option is selected. */
  'onValueChange'?: (value: TValue) => void;
  /** Turns off every option. */
  'disabled'?: boolean;
  /** The group's accessible name, when no visible label names it. */
  'aria-label'?: string;
  /** The id of a visible label that names the group. */
  'aria-labelledby'?: string;
  /** Classes added to the control's own. */
  'className'?: string;
}

/**
 * A row of options of which exactly one is selected. Arrow keys move between them.
 */
export function SegmentedControl<TValue extends string>({
  options,
  value,
  defaultValue,
  onValueChange,
  disabled,
  className,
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
      className={cn(
        'inline-flex gap-1.5 rounded-full bg-seg-bg p-1.5 transition-opacity duration-150 data-disabled:opacity-40',
        className,
      )}
      {...aria}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          className="cursor-pointer rounded-full px-4 py-1.5 text-body/[1.5] font-semibold whitespace-nowrap text-text transition-colors duration-150 select-none not-data-disabled:not-data-pressed:hover:bg-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link data-disabled:cursor-default data-pressed:bg-accent data-pressed:text-on-accent"
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
