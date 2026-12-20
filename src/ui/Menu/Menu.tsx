import { Menu as BaseMenu } from '@base-ui/react/menu';
import { useRef } from 'react';
import type { ComponentProps, ComponentType, ReactElement, ReactNode } from 'react';

import type { IIconProps } from '@/ui/icons/icons';
import type { TPopupAlign, TPopupSide } from '@/ui/Popover/Popover';
import { panelClasses } from '@/ui/Popover/Popover.styles';
import { cn } from '@/utils/cn';

export interface IMenuProps {
  /** The element that opens the menu, such as an `IconButton` labeled "More actions". */
  trigger: ReactElement;
  /** The `MenuItem`s. */
  children: ReactNode;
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
 * through it.
 */
export function Menu({
  trigger,
  children,
  open,
  onOpenChange,
  side = 'bottom',
  align = 'end',
  className,
}: IMenuProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);

  return (
    <BaseMenu.Root open={open} onOpenChange={(next) => onOpenChange?.(next)}>
      {/* The panel is placed against this wrapper, not the trigger, so it stays put when the
          trigger animates. */}
      <span ref={anchorRef} className="inline-flex">
        <BaseMenu.Trigger render={trigger} />
      </span>

      <BaseMenu.Portal>
        <BaseMenu.Positioner
          anchor={anchorRef}
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={16}
          className="z-30"
        >
          <BaseMenu.Popup className={cn(panelClasses, 'min-w-48 p-1.5', className)}>
            {children}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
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
