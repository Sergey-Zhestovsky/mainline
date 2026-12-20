import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import type { ComponentProps, ReactNode } from 'react';

import { CheckIcon, MinusIcon } from '@/ui/icons/icons';
import { cn } from '@/utils/cn';

/** The sign in a checked box: a tick, or a minus for an action that clears, like "Deselect all". */
export type TCheckboxMark = 'check' | 'minus';

export interface ICheckboxProps extends Omit<
  ComponentProps<typeof BaseCheckbox.Root>,
  'children' | 'className'
> {
  /** Text beside the box. Without it, give the checkbox an `aria-label`. */
  label?: ReactNode;
  /**
   * The sign shown while checked. Defaults to `'check'`. A partly checked box (`indeterminate`)
   * always shows a minus.
   */
  mark?: TCheckboxMark;
  /** Classes for the outer element: the `<label>`, or a `<span>` when there is no label. */
  className?: string;
}

const boxClasses = `group relative inline-flex size-4.5 flex-none cursor-pointer items-center justify-center rounded-[5px] border-[1.5px] border-field-border bg-field-bg text-on-accent transition-colors duration-150 not-data-disabled:hover:border-field-border-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link data-checked:border-accent data-checked:bg-accent not-data-disabled:data-checked:hover:border-accent data-disabled:cursor-default data-indeterminate:border-accent data-indeterminate:bg-accent`;

/**
 * A checkbox with an optional label. Pass `indeterminate` for a partly checked state.
 */
export function Checkbox({ label, mark = 'check', className, disabled, ...props }: ICheckboxProps) {
  const isMinus = mark === 'minus';

  const box = (
    <BaseCheckbox.Root className={boxClasses} disabled={disabled} {...props}>
      <BaseCheckbox.Indicator className="flex">
        <CheckIcon
          size={12}
          strokeWidth={4}
          className={cn(isMinus ? 'hidden' : 'group-data-indeterminate:hidden')}
        />
        <MinusIcon
          size={12}
          strokeWidth={4}
          className={cn(!isMinus && 'hidden group-data-indeterminate:block')}
        />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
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
        {box}
      </span>
    );
  }

  return (
    <label
      className={cn(
        'inline-flex items-center gap-2.5 text-body transition-opacity duration-150',
        disabled ? 'opacity-40' : 'cursor-pointer',
        className,
      )}
    >
      {box}
      {label}
    </label>
  );
}
