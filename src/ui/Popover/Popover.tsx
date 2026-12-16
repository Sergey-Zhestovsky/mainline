import { Popover as BasePopover } from '@base-ui/react/popover';
import { useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';

import { panelClasses } from './Popover.styles';
import { EPopupAlign, EPopupSide } from './Popover.types';

export interface IPopoverProps {
  /** The element that opens the panel, such as a `Button`. It gets `aria-expanded`. */
  'trigger': ReactElement;
  /** The panel's accessible name, e.g. "Settings". */
  'aria-label': string;
  'children': ReactNode;
  'open'?: boolean;
  'defaultOpen'?: boolean;
  'onOpenChange'?: (open: boolean) => void;
  'side'?: EPopupSide;
  'align'?: EPopupAlign;
  'className'?: string;
}

/**
 * A panel that drops from a button and holds controls, such as the Settings panel or the choices
 * before a training session. Escape and a click outside close it, and focus returns to the trigger.
 */
export function Popover({
  trigger,
  children,
  open,
  defaultOpen,
  onOpenChange,
  side = EPopupSide.Bottom,
  align = EPopupAlign.End,
  className = 'p-5',
  'aria-label': ariaLabel,
}: IPopoverProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);

  return (
    <BasePopover.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => onOpenChange?.(next)}
    >
      {/* The panel is placed against this wrapper because if the Trigger element is animated, the
          panel would follow them. */}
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
          <BasePopover.Popup aria-label={ariaLabel} className={`${panelClasses} ${className}`}>
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
