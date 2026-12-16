import { Popover as BasePopover } from '@base-ui/react/popover';
import { useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';

import { cn } from '@/utils/cn';

import { panelClasses } from './Popover.styles';

export type TPopupSide = 'top' | 'bottom' | 'left' | 'right';

export type TPopupAlign = 'start' | 'center' | 'end';

export interface IPopoverProps {
  /** The element that opens the panel, such as a `Button`. It gets `aria-expanded`. */
  'trigger': ReactElement;
  /** The panel's accessible name, e.g. "Settings". */
  'aria-label': string;
  /** The panel's content. */
  'children': ReactNode;
  /** Whether it is open, for a controlled popover. */
  'open'?: boolean;
  /** Whether it starts open, for an uncontrolled popover. */
  'defaultOpen'?: boolean;
  /** Called when it opens or closes. */
  'onOpenChange'?: (open: boolean) => void;
  /** The side of the trigger it opens on. Defaults to `'bottom'`. */
  'side'?: TPopupSide;
  /** How it lines up with the trigger. Defaults to `'end'`. */
  'align'?: TPopupAlign;
  /** Classes added to the panel's own. */
  'className'?: string;
}

/**
 * A panel of controls opened from a trigger, such as Settings. Escape and a click outside close
 * it, and focus returns to the trigger.
 */
export function Popover({
  trigger,
  children,
  open,
  defaultOpen,
  onOpenChange,
  side = 'bottom',
  align = 'end',
  className,
  'aria-label': ariaLabel,
}: IPopoverProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);

  return (
    <BasePopover.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => onOpenChange?.(next)}
    >
      {/* The panel is placed against this wrapper, not the trigger, so it stays put when the
          trigger animates. */}
      <span ref={anchorRef} className="inline-flex">
        <BasePopover.Trigger render={trigger} />
      </span>

      <BasePopover.Portal>
        <BasePopover.Positioner
          anchor={anchorRef}
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={16}
          className="z-30"
        >
          <BasePopover.Popup aria-label={ariaLabel} className={cn(panelClasses, 'p-5', className)}>
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
