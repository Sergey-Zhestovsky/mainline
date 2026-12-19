import { Switch as BaseSwitch } from '@base-ui/react/switch';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/utils/cn';

export interface ISwitchProps extends Omit<
  ComponentProps<typeof BaseSwitch.Root>,
  'children' | 'className'
> {
  /** Text beside the switch. Without it, give the switch an `aria-label` or `aria-labelledby`. */
  label?: ReactNode;
  /** Classes for the outer element: the `<label>`, or a `<span>` when there is no label. */
  className?: string;
}

/**
 * An on/off switch with an optional label.
 */
export function Switch({ label, className, disabled, ...props }: ISwitchProps) {
  const control = (
    <BaseSwitch.Root
      className="group inline-flex h-11 w-14 flex-none cursor-pointer items-center focus-visible:outline-none data-disabled:cursor-default"
      disabled={disabled}
      {...props}
    >
      <span className="flex h-7.5 w-13 items-center rounded-full bg-track p-0.75 transition-colors duration-250 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-link group-data-checked:bg-accent">
        <BaseSwitch.Thumb className="size-6 rounded-full bg-piece-white transition-transform duration-250 data-checked:translate-x-5.5 data-checked:bg-on-accent motion-reduce:transition-none" />
      </span>
    </BaseSwitch.Root>
  );

  if (label === undefined) {
    return (
      <span
        className={cn(
          'inline-flex transition-opacity duration-150',
          disabled && 'opacity-40',
          className,
        )}
      >
        {control}
      </span>
    );
  }

  return (
    <label
      className={cn(
        'inline-flex items-center gap-3 text-body transition-opacity duration-150',
        disabled ? 'opacity-40' : 'cursor-pointer',
        className,
      )}
    >
      {control}
      {label}
    </label>
  );
}
