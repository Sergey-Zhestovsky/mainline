import { Dialog } from '@base-ui/react/dialog';
import type { ComponentType, ReactElement, ReactNode } from 'react';

import { Button } from '@/ui/Button/Button';
import { EButtonTone, EButtonVariant } from '@/ui/Button/Button.types';
import type { IIconProps } from '@/ui/icons/icons';

import {
  backdropClasses,
  footerClasses,
  popupClasses,
  titleClasses,
  viewportClasses,
} from './Modal.styles';

export interface IConfirmDialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** An element that opens the dialog. Leave it out to control `open` yourself. */
  trigger?: ReactElement;
  title: ReactNode;
  /** What will happen. Can include an `Alert` for "this can't be undone". */
  children?: ReactNode;
  confirmLabel: ReactNode;
  /** The cancel button's label. Defaults to "Cancel". */
  cancelLabel?: ReactNode;
  /** An icon before the confirm label, such as `TrashIcon`. */
  confirmIcon?: ComponentType<IIconProps>;
  /** The confirm button's style. Defaults to `Primary`. */
  confirmVariant?: EButtonVariant;
  /** The confirm button's tone. Defaults to `Default`. */
  confirmTone?: EButtonTone;
  /** Called when the user confirms; the dialog then closes. */
  onConfirm: () => void;
  /** Let a click outside close it, as Cancel does. Off by default: the user has to choose. */
  closeOnOutsideClick?: boolean;
  /** Tailwind max-width class for the box. Defaults to 520px. */
  widthClassName?: string;
}

/**
 * Asks the user to confirm an action before it happens, e.g. a delete or a restore. Unlike `Modal`
 * it has no close button, and by default a click outside does not close it: the user picks Cancel or
 * confirms. Escape cancels. It is built on `Dialog`, not Base UI's `AlertDialog`, because only
 * `Dialog` can allow `closeOnOutsideClick`; the box keeps the `alertdialog` role.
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
  confirmVariant = EButtonVariant.Primary,
  confirmTone = EButtonTone.Default,
  onConfirm,
  closeOnOutsideClick = false,
  widthClassName = 'max-w-130',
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
          <Dialog.Popup role="alertdialog" className={`${popupClasses} ${widthClassName}`}>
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
              <Dialog.Close render={<Button variant={EButtonVariant.Secondary} />}>
                {cancelLabel}
              </Dialog.Close>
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
