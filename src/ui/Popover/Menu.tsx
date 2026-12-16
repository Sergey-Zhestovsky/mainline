import { Menu as BaseMenu } from '@base-ui/react/menu';
import { useRef } from 'react';
import type { ComponentProps, ComponentType, ReactElement, ReactNode } from 'react';

import type { IIconProps } from '@/ui/icons/icons';

import { panelClasses } from './Popover.styles';
import { EPopupAlign, EPopupSide } from './Popover.types';

export interface IMenuProps {
  /** The element that opens the menu, such as an `IconButton` labelled "More actions". */
  trigger: ReactElement;
  /** `MenuItem`s. */
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: EPopupSide;
  align?: EPopupAlign;
  className?: string;
}

/** A list of actions that drops from a button, such as a row's ⋯ menu or Sort. Arrow keys move through it. */
export function Menu({
  trigger,
  children,
  open,
  onOpenChange,
  side = EPopupSide.Bottom,
  align = EPopupAlign.End,
  className = 'min-w-48',
}: IMenuProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);

  return (
    <BaseMenu.Root open={open} onOpenChange={(next) => onOpenChange?.(next)}>
      {/* The panel is placed against this wrapper because if the Trigger element is animated, the
          panel would follow them. */}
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
          <BaseMenu.Popup className={`${panelClasses} p-1.5 ${className}`}>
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
  /** A destructive action, shown in the "bad" color. */
  danger?: boolean;
  className?: string;
}

export function MenuItem({
  icon: Icon,
  danger = false,
  className = '',
  children,
  ...props
}: IMenuItemProps) {
  return (
    <BaseMenu.Item
      className={`flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2 text-body font-medium outline-none select-none data-disabled:cursor-default data-disabled:opacity-40 data-highlighted:bg-wash ${danger ? 'text-bad-text' : 'text-text'} ${className}`}
      {...props}
    >
      {Icon && <Icon size={18} className="flex-none" />}
      {children}
    </BaseMenu.Item>
  );
}
