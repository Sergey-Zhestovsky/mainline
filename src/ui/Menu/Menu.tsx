import { Menu as BaseMenu } from '@base-ui/react/menu';
import { useRef, useState } from 'react';
import type { ComponentProps, ComponentType, ReactElement, ReactNode } from 'react';

import type { IIconProps } from '@/ui/icons/icons';
import type { TPopupAlign, TPopupSide } from '@/ui/Popover/Popover';
import { panelClasses } from '@/ui/Popover/Popover.styles';
import { cn } from '@/utils/cn';

import type { TMenuHandle } from './Menu.handle';

export interface IMenuProps<Payload = unknown> {
  /**
   * The element that opens the menu, such as an `IconButton` labeled "More actions". Leave it out
   * when `MenuTrigger`s open the menu through `handle`.
   */
  trigger?: ReactElement;
  /**
   * Connects the menu with `MenuTrigger`s rendered elsewhere, such as the ⋯ buttons of a list's
   * rows. One menu then serves them all.
   */
  handle?: TMenuHandle<Payload>;
  /** The `MenuItem`s. A function gets the payload of the `MenuTrigger` that opened the menu. */
  children: ReactNode | ((payload: Payload | undefined) => ReactNode);
  /** Whether it is open, for a controlled menu. */
  open?: boolean;
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** The side of the trigger it opens on. Defaults to `'bottom'`. */
  side?: TPopupSide;
  /** How it lines up with the trigger. Defaults to `'end'`. */
  align?: TPopupAlign;
  /** Classes added to the panel's own. */
  className?: string;
}

/**
 * Shows a list of actions opened from a trigger, such as a row's ⋯ menu. Arrow keys move
 * through it. With a `handle`, any number of `MenuTrigger`s share it.
 */
export function Menu<Payload = unknown>({
  trigger,
  handle,
  children,
  open,
  onOpenChange,
  side = 'bottom',
  align = 'end',
  className,
}: IMenuProps<Payload>) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  // The wrapper of the `MenuTrigger` that opened the menu last.
  const [triggerAnchor, setTriggerAnchor] = useState<Element | null>(null);

  return (
    <BaseMenu.Root<Payload>
      handle={handle}
      open={open}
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
              <BaseMenu.Trigger render={trigger} />
            </span>
          )}

          <BaseMenu.Portal>
            <BaseMenu.Positioner
              anchor={trigger ? anchorRef : triggerAnchor}
              side={side}
              align={align}
              sideOffset={8}
              collisionPadding={16}
              className="z-30"
            >
              <BaseMenu.Popup className={cn(panelClasses, 'min-w-48 p-1.5', className)}>
                {typeof children === 'function' ? children(payload) : children}
              </BaseMenu.Popup>
            </BaseMenu.Positioner>
          </BaseMenu.Portal>
        </>
      )}
    </BaseMenu.Root>
  );
}

export interface IMenuTriggerProps<Payload> {
  /** The handle of the `Menu` it opens. */
  handle: TMenuHandle<Payload>;
  /** Passed to the menu's items when this trigger opens it, such as the trigger's row. */
  payload?: Payload;
  /** The element that opens the menu, such as an `IconButton` labeled "More actions". */
  trigger: ReactElement;
}

/**
 * Opens a shared `Menu` from anywhere, such as a list's row. It costs far less than a `Menu` of
 * its own, so a long list stays quick to show.
 */
export function MenuTrigger<Payload>({ handle, payload, trigger }: IMenuTriggerProps<Payload>) {
  return (
    // The menu is placed against this wrapper, not the trigger, so it stays put when the trigger
    // animates.
    <span className="inline-flex">
      <BaseMenu.Trigger handle={handle} payload={payload} render={trigger} />
    </span>
  );
}

export interface IMenuItemProps extends Omit<ComponentProps<typeof BaseMenu.Item>, 'className'> {
  /** An icon before the label, such as `PlayIcon`. The item sets its size. */
  icon?: ComponentType<IIconProps>;
  /** Marks a destructive action, such as Delete. */
  danger?: boolean;
  /** Classes added to the item's own. */
  className?: string;
}

/**
 * Renders one action in a `Menu`.
 */
export function MenuItem({
  icon: Icon,
  danger = false,
  className,
  children,
  ...props
}: IMenuItemProps) {
  return (
    <BaseMenu.Item
      className={cn(
        'flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2 text-body font-medium outline-none select-none data-disabled:cursor-default data-disabled:opacity-40 not-data-disabled:data-highlighted:bg-wash',
        danger ? 'text-bad-text' : 'text-text',
        className,
      )}
      {...props}
    >
      {Icon && <Icon size={18} className="flex-none" />}
      {children}
    </BaseMenu.Item>
  );
}
