import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { ReactNode } from 'react';

import { panelClasses } from '@/ui/Popover/Popover.styles';
import { cn } from '@/utils/cn';

import type { TTooltipHandle } from './Tooltip.handle';

export type TTooltipSide = 'top' | 'bottom' | 'left' | 'right';

/** How long the pointer rests on a trigger before the tooltip opens, unless the trigger says. */
const DEFAULT_DELAY = 400;

export interface ITooltipProps<Payload> {
  /** Connects the tooltip with its `TooltipTrigger`s. One tooltip serves them all. */
  handle: TTooltipHandle<Payload>;
  /** The tooltip's content. It gets the payload of the `TooltipTrigger` that opened it. */
  children: (payload: Payload | undefined) => ReactNode;
  /** The side of the trigger it opens on. Defaults to `'right'`. */
  side?: TTooltipSide;
  /** Classes added to the tooltip's own, such as its padding. */
  className?: string;
}

/**
 * Shows a picture or hint while the pointer rests on a `TooltipTrigger`, such as a bigger board.
 * It is for mouse users only: touch screens don't show it, so its content must not be the only
 * way to learn something.
 */
export function Tooltip<Payload>({
  handle,
  children,
  side = 'right',
  className,
}: ITooltipProps<Payload>) {
  return (
    <BaseTooltip.Root<Payload> handle={handle} disableHoverablePopup>
      {({ payload }) => (
        <BaseTooltip.Portal>
          <BaseTooltip.Positioner side={side} sideOffset={8} collisionPadding={16} className="z-30">
            <BaseTooltip.Popup className={cn(panelClasses, 'p-1.5', className)}>
              {children(payload)}
            </BaseTooltip.Popup>
          </BaseTooltip.Positioner>
        </BaseTooltip.Portal>
      )}
    </BaseTooltip.Root>
  );
}

export interface ITooltipTriggerProps<Payload> {
  /** The handle of the `Tooltip` it opens. */
  handle: TTooltipHandle<Payload>;
  /** Passed to the tooltip's content when this trigger opens it, such as the trigger's row. */
  payload?: Payload;
  /** What the pointer rests on to open the tooltip, such as a small board. */
  children: ReactNode;
  /** How long the pointer rests on it before the tooltip opens, in milliseconds. Defaults to 400. */
  delay?: number;
  /** Classes added to the wrapper around `children`, such as its width. */
  className?: string;
}

/**
 * Opens a shared `Tooltip` when the pointer rests on its content. It costs far less than a
 * `Tooltip` of its own, so a long list stays quick to show.
 */
export function TooltipTrigger<Payload>({
  handle,
  payload,
  children,
  delay = DEFAULT_DELAY,
  className,
}: ITooltipTriggerProps<Payload>) {
  return (
    <BaseTooltip.Trigger
      handle={handle}
      payload={payload}
      delay={delay}
      render={<div className={className} />}
    >
      {children}
    </BaseTooltip.Trigger>
  );
}
