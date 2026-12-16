import { Dialog } from '@base-ui/react/dialog';
import type { ReactElement, ReactNode } from 'react';

import { IconButton } from '@/ui/IconButton/IconButton';
import { CloseIcon } from '@/ui/icons/icons';

import {
  backdropClasses,
  footerClasses,
  popupClasses,
  titleClasses,
  viewportClasses,
} from './Modal.styles';

export interface IModalProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** An element that opens the modal, such as a `Button`. Leave it out to control `open` yourself. */
  trigger?: ReactElement;
  title: ReactNode;
  /** The body, between the header and the footer. */
  children?: ReactNode;
  /** Buttons for the footer. Use `ModalClose` for one that only closes the modal. */
  footer?: ReactNode;
  /** The close button's accessible name. */
  closeLabel?: string;
  /** Tailwind max-width class for the box. Defaults to 640px. */
  widthClassName?: string;
}

/**
 * A modal dialog: a box over a dimmed page with a serif title, a close button, the body and an
 * optional footer. Escape, the close button and a click outside close it; focus is trapped inside.
 */
export function Modal({
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  title,
  children,
  footer,
  closeLabel = 'Close',
  widthClassName = 'max-w-160',
}: IModalProps) {
  return (
    <Dialog.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => onOpenChange?.(next)}
    >
      {trigger && <Dialog.Trigger render={trigger} />}

      <Dialog.Portal>
        <Dialog.Backdrop className={backdropClasses} />
        <Dialog.Viewport className={viewportClasses}>
          <Dialog.Popup className={`${popupClasses} ${widthClassName}`}>
            <div className="flex items-center justify-between gap-4">
              <Dialog.Title className={titleClasses}>{title}</Dialog.Title>
              <Dialog.Close
                render={
                  <IconButton
                    icon={CloseIcon}
                    aria-label={closeLabel}
                    className="-mr-2 text-text"
                  />
                }
              />
            </div>
            {children}
            {footer !== undefined && <div className={footerClasses}>{footer}</div>}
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

/** Makes its child button close the modal it is in, e.g. Cancel. */
export function ModalClose({ children }: IModalCloseProps) {
  return <Dialog.Close render={children} />;
}
