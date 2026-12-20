import { Dialog } from '@base-ui/react/dialog';
import type { ReactElement, ReactNode } from 'react';

import { IconButton } from '@/ui/IconButton/IconButton';
import { CloseIcon } from '@/ui/icons/icons';
import { cn } from '@/utils/cn';
import { hasContent } from '@/utils/has-content';

import {
  backdropClasses,
  footerClasses,
  popupClasses,
  titleClasses,
  viewportClasses,
} from './Modal.styles';

export interface IModalProps {
  /** Whether it is open, for a controlled modal. */
  open?: boolean;
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** An element that opens the modal, such as a `Button`. Leave it out to control `open` yourself. */
  trigger?: ReactElement;
  /** The heading, which also names the dialog. */
  title: ReactNode;
  /** The body, between the header and the footer. */
  children?: ReactNode;
  /** Buttons for the footer. Use `ModalClose` for one that only closes the modal. */
  footer?: ReactNode;
  /**
   * Keeps the modal open on a click outside it, such as while it holds unsaved input. Escape and
   * the close button still close it.
   */
  disablePointerDismissal?: boolean;
  /** The close button's accessible name. Defaults to "Close". */
  closeAriaLabel?: string;
  /** Classes added to the box's own, such as `max-w-200` for a wider box than the default 640px. */
  className?: string;
}

/**
 * Shows a modal dialog with a title, a close button, a body and an optional footer. Escape, the
 * close button and a click outside close it. Focus stays inside while it is open.
 */
export function Modal({
  open,
  onOpenChange,
  trigger,
  title,
  children,
  footer,
  disablePointerDismissal = false,
  closeAriaLabel = 'Close',
  className,
}: IModalProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => onOpenChange?.(next)}
      disablePointerDismissal={disablePointerDismissal}
    >
      {trigger && <Dialog.Trigger render={trigger} />}

      <Dialog.Portal>
        <Dialog.Backdrop className={backdropClasses} />
        <Dialog.Viewport className={viewportClasses}>
          <Dialog.Popup className={cn(popupClasses, 'max-w-160', className)}>
            <div className="flex items-center justify-between gap-4">
              <Dialog.Title className={titleClasses}>{title}</Dialog.Title>
              <Dialog.Close
                render={
                  <IconButton
                    icon={CloseIcon}
                    aria-label={closeAriaLabel}
                    className="-mr-2 text-text"
                  />
                }
              />
            </div>
            {children}
            {hasContent(footer) && <div className={footerClasses}>{footer}</div>}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export interface IModalCloseProps {
  /** The button, such as `<Button>Cancel</Button>`. Clicking it closes the modal it is in. */
  children: ReactElement;
}

/**
 * Makes its child button close the modal it is in, such as Cancel.
 */
export function ModalClose({ children }: IModalCloseProps) {
  return <Dialog.Close render={children} />;
}
