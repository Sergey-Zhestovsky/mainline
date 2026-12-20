import { Slider as BaseSlider } from '@base-ui/react/slider';
import type { AriaAttributes } from 'react';

import { cn } from '@/utils/cn';

type TSliderRootPropNames =
  | 'value'
  | 'defaultValue'
  | 'onValueChange'
  | 'onValueCommitted'
  | 'min'
  | 'max'
  | 'step'
  | 'disabled';

export interface ISliderProps
  extends
    Pick<BaseSlider.Root.Props<number>, TSliderRootPropNames>,
    Pick<AriaAttributes, 'aria-label' | 'aria-labelledby'> {
  /** Formats the value shown beside the track, and the value read out by screen readers. */
  formatValue?: (value: number) => string;
  /** Shows the formatted value beside the track. Defaults to true. */
  showValue?: boolean;
  /** Classes added to the slider's own. */
  className?: string;
}

const formatDefault = (value: number) => String(value);

/**
 * Renders a slider that picks one number.
 */
export function Slider({
  formatValue = formatDefault,
  showValue = true,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: ISliderProps) {
  return (
    <BaseSlider.Root
      className={cn(
        'flex items-center gap-2.5 transition-opacity duration-150 data-disabled:opacity-40',
        className,
      )}
      {...props}
    >
      <BaseSlider.Control className="flex h-6 w-34.5 cursor-pointer touch-none items-center px-2.25 data-disabled:cursor-default">
        <BaseSlider.Track className="h-2 w-full rounded-full bg-track">
          <BaseSlider.Indicator className="rounded-full bg-accent" />
          <BaseSlider.Thumb
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            getAriaValueText={(_formatted, value) => formatValue(value)}
            className="size-4.5 rounded-full bg-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-link"
          />
        </BaseSlider.Track>
      </BaseSlider.Control>
      {showValue && (
        <BaseSlider.Value className="w-10 text-body font-semibold tabular-nums">
          {(_formatted, values) => formatValue(values[0] ?? 0)}
        </BaseSlider.Value>
      )}
    </BaseSlider.Root>
  );
}
