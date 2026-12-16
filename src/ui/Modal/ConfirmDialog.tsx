import { Dialog } from '@base-ui/react/dialog';
import type { ComponentType, ReactElement, ReactNode } from 'react';

import { Button } from '@/ui/Button/Button';
import type { TButtonTone, TButtonVariant } from '@/ui/Button/Button';
import type { IIconProps } from '@/ui/icons/icons';
import { cn } from '@/utils/cn';

import {
  backdropClasses,
  footerClasses,
  popupClasses,
  titleClasses,
  viewportClasses,
} from './Modal.styles';

export interface IConfirmDialogProps {
  /** Whether it is open, for a controlled dialog. */
  open?: boolean;
  /** Whether it starts open, for an uncontrolled dialog. */
  defaultOpen?: boolean;
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** An element that opens the dialog. Leave it out to control `open` yourself. */
  trigger?: ReactElement;
  /** The question, which also names the dialog. */
  title: ReactNode;
  /** What will happen. Can include an `Alert` for "this can't be undone". */
  children?: ReactNode;
  /** The confirm button's label, such as "Delete". */
  confirmLabel: ReactNode;
  /** The cancel button's label. Defaults to "Cancel". */
  cancelLabel?: ReactNode;
  /** An icon before the confirm label, such as `TrashIcon`. */
  confirmIcon?: ComponentType<IIconProps>;
  /** The confirm button's style. Defaults to `'primary'`. */
  confirmVariant?: TButtonVariant;
  /** The confirm button's tone. Defaults to `'default'`. */
  confirmTone?: TButtonTone;
  /** Called when the user confirms; the dialog then closes. */
  onConfirm: () => void;
  /** Let a click outside close it, as Cancel does. Off by default: the user has to choose. */
  closeOnOutsideClick?: boolean;
  /** Classes added to the box's own, such as `max-w-160` for a wider box than the default 520px. */
  className?: string;
}

/**
 * Asks the user to confirm an action, such as a delete. Unlike `Modal` it has no close button and
 * by default ignores a click outside, so the user has to choose; Escape cancels. It is built on
 * `Dialog`, not `AlertDialog`, because only `Dialog` supports `closeOnOutsideClick`; the popup
 * keeps the `alertdialog` role.
 */
export function ConfirmDialog({
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  title,
  children,
  cancelLabel = 'Cancel',
  confirmLabel,
  confirmIcon,
  confirmVariant = 'primary',
  confirmTone = 'default',
  onConfirm,
  closeOnOutsideClick = false,
  className,
}: IConfirmDialogProps) {
  return (
    <Dialog.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => onOpenChange?.(next)}
      disablePointerDismissal={!closeOnOutsideClick}
    >
      {trigger && <Dialog.Trigger render={trigger} />}

      <Dialog.Portal>
        <Dialog.Backdrop className={backdropClasses} />
        <Dialog.Viewport className={viewportClasses}>
          <Dialog.Popup role="alertdialog" className={cn(popupClasses, 'max-w-130', className)}>
            <Dialog.Title className={titleClasses}>{title}</Dialog.Title>
            {children !== undefined && (
              <Dialog.Description
                render={<div />}
                className="flex flex-col gap-6 text-body text-muted"
              >
                {children}
              </Dialog.Description>
            )}

            <div className={footerClasses}>
              <Dialog.Close render={<Button variant="secondary" />}>{cancelLabel}</Dialog.Close>
              <Dialog.Close
                render={<Button variant={confirmVariant} tone={confirmTone} icon={confirmIcon} />}
                onClick={onConfirm}
              >
                {confirmLabel}
              </Dialog.Close>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
