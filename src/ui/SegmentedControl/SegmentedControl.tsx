import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { type ComponentType, type ReactNode, useState } from 'react';

import type { IIconProps } from '@/ui/icons/icons';
import { cn } from '@/utils/cn';

/** An option that shows text. */
export interface ISegmentedTextOption<TValue extends string> {
  /** The value reported when it is selected. */
  value: TValue;
  /** The text on the option. */
  label: ReactNode;
}

/** An option that shows an icon alone. */
export interface ISegmentedIconOption<TValue extends string> {
  /** The value reported when it is selected. */
  'value': TValue;
  /** The icon on the option. */
  'icon': ComponentType<IIconProps>;
  /** The option's accessible name, since it shows no text. */
  'aria-label': string;
}

export type TSegmentedOption<TValue extends string> =
  ISegmentedTextOption<TValue> | ISegmentedIconOption<TValue>;

export interface ISegmentedControlProps<TValue extends string> {
  /** The choices, in display order. */
  'options': readonly TSegmentedOption<TValue>[];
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
 * Renders a row of options with exactly one selected. Arrow keys move between them.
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
    // Selecting the pressed option again would empty the group. One option must stay selected.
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
      {options.map((option) => {
        const isIcon = 'icon' in option;
        return (
          <Toggle
            key={option.value}
            value={option.value}
            aria-label={isIcon ? option['aria-label'] : undefined}
            className={cn(
              'cursor-pointer rounded-full py-1.5 text-body/[1.5] font-semibold whitespace-nowrap text-text transition-colors duration-150 select-none not-data-disabled:not-data-pressed:hover:bg-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link data-disabled:cursor-default data-pressed:bg-accent data-pressed:text-on-accent',
              isIcon ? 'flex px-3' : 'px-4',
            )}
          >
            {isIcon ? <option.icon size={20} /> : option.label}
          </Toggle>
        );
      })}
    </ToggleGroup>
  );
}
