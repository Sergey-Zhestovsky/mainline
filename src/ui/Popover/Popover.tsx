import { Popover as BasePopover } from '@base-ui/react/popover';
import { useRef, useState } from 'react';
import type { MouseEvent, ReactElement, ReactNode } from 'react';

import { cn } from '@/utils/cn';

import type { TPopoverHandle } from './Popover.handle';
import { panelClasses } from './Popover.styles';

export type TPopupSide = 'top' | 'bottom' | 'left' | 'right';

export type TPopupAlign = 'start' | 'center' | 'end';

export interface IPopoverProps<Payload = unknown> {
  /**
   * The element that opens the panel, such as a `Button`. It gets `aria-expanded`. Leave it out
   * when `PopoverTrigger`s open the panel through `handle`.
   */
  'trigger'?: ReactElement;
  /**
   * Connects the panel with `PopoverTrigger`s rendered elsewhere, such as the Train buttons of a
   * list's rows. One panel then serves them all.
   */
  'handle'?: TPopoverHandle<Payload>;
  /** The panel's accessible name, e.g. "Settings". */
  'aria-label': string;
  /** The panel's content. A function gets the payload of the `PopoverTrigger` that opened it. */
  'children': ReactNode | ((payload: Payload | undefined) => ReactNode);
  /** Whether it is open, for a controlled popover. */
  'open'?: boolean;
  /** Called when it opens or closes. */
  'onOpenChange'?: (open: boolean) => void;
  /**
   * Whether the page is locked while it is open: the page doesn't scroll, and a click outside
   * only closes the panel. On touch screens the page still scrolls. Defaults to false.
   */
  'modal'?: boolean;
  /** The side of the trigger it opens on. Defaults to `'bottom'`. */
  'side'?: TPopupSide;
  /** How it lines up with the trigger. Defaults to `'end'`. */
  'align'?: TPopupAlign;
  /** Classes added to the panel's own. */
  'className'?: string;
}

/**
 * Shows a panel of controls opened from a trigger, such as Settings. Escape and a click outside
 * close it, and focus returns to the trigger. With a `handle`, any number of `PopoverTrigger`s
 * share it.
 */
export function Popover<Payload = unknown>({
  trigger,
  handle,
  children,
  open,
  onOpenChange,
  modal = false,
  side = 'bottom',
  align = 'end',
  className,
  'aria-label': ariaLabel,
}: IPopoverProps<Payload>) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  // The wrapper of the `PopoverTrigger` that opened the panel last.
  const [triggerAnchor, setTriggerAnchor] = useState<Element | null>(null);

  return (
    <BasePopover.Root<Payload>
      handle={handle}
      open={open}
      modal={modal}
      onOpenChange={(next, details) => {
        if (next && details.trigger) setTriggerAnchor(details.trigger.parentElement);
        onOpenChange?.(next);
      }}
    >
      {({ payload }) => (
        <>
          {trigger && (
            // The panel is placed against this wrapper, not the trigger, so it stays put when the
            // trigger animates.
            <span ref={anchorRef} className="inline-flex">
              <BasePopover.Trigger render={trigger} />
            </span>
          )}

          <BasePopover.Portal>
            <BasePopover.Positioner
              anchor={trigger ? anchorRef : triggerAnchor}
              side={side}
              align={align}
              sideOffset={8}
              collisionPadding={16}
              className="z-30"
            >
              <BasePopover.Popup
                aria-label={ariaLabel}
                className={cn(panelClasses, 'p-5', className)}
              >
                {typeof children === 'function' ? children(payload) : children}
              </BasePopover.Popup>
            </BasePopover.Positioner>
          </BasePopover.Portal>
        </>
      )}
    </BasePopover.Root>
  );
}

export interface IPopoverTriggerProps<Payload> {
  /** The handle of the `Popover` it opens. */
  handle: TPopoverHandle<Payload>;
  /** Passed to the panel's content when this trigger opens it, such as the trigger's row. */
  payload?: Payload;
  /** The element that opens the panel, such as a `Button`. It gets `aria-expanded`. */
  trigger: ReactElement;
  /** Whether a press opens the panel. When false, a press only calls `onClick`. Defaults to true. */
  opens?: boolean;
  /** Called when the trigger is pressed, before the panel opens. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

/**
 * Opens a shared `Popover` from anywhere, such as a list's row. It costs far less than a
 * `Popover` of its own, so a long list stays quick to show.
 */
export function PopoverTrigger<Payload>({
  handle,
  payload,
  trigger,
  opens = true,
  onClick,
}: IPopoverTriggerProps<Payload>) {
  return (
    // The panel is placed against this wrapper, not the trigger, so it stays put when the
    // trigger animates.
    <span className="inline-flex">
      <BasePopover.Trigger
        handle={handle}
        payload={payload}
        render={trigger}
        onClick={(event) => {
          if (!opens) event.preventBaseUIHandler();
          onClick?.(event);
        }}
      />
    </span>
  );
}
