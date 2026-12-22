import type { ReactNode } from 'react';

import { Button } from '@/ui/Button/Button';
import { ExternalLinkIcon } from '@/ui/icons/icons';
import { Logo } from '@/ui/Logo/Logo';
import { Modal, ModalClose } from '@/ui/Modal/Modal';
import { SOURCE_URL, THIRD_PARTY_LICENSES_URL } from '@/utils/source-links';

export interface IAboutDialogProps {
  /** Whether it is open. */
  open: boolean;
  /** Called when it opens or closes. */
  onOpenChange: (open: boolean) => void;
}

interface IExternalLinkItemProps {
  /** Where the link goes; it opens in a new tab. */
  href: string;
  /** The link text. */
  children: ReactNode;
}

/** Shows one list item with a link that opens in a new tab, marked with an external-link icon. */
function ExternalLinkItem({ href, children }: IExternalLinkItemProps) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 text-title-sm text-link underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
      >
        {children}
        <ExternalLinkIcon size={14} />
      </a>
    </li>
  );
}

/**
 * Names the app and its version, its license and the work it builds on.
 */
export function AboutDialog({ open, onOpenChange }: IAboutDialogProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="About Mainline"
      className="max-w-120"
      footer={
        <ModalClose>
          <Button>Close</Button>
        </ModalClose>
      }
    >
      <div className="flex items-center gap-3.5">
        <Logo size={44} />
        <div className="flex flex-col gap-0.5">
          <p className="text-title">Mainline</p>
          <p className="text-body text-muted">Version {__APP_VERSION__}</p>
        </div>
      </div>

      <p className="text-body">
        Turns your PGN repertoires into drills. Free software under the GNU GPL v3. Your chapters
        never leave this browser.
      </p>

      <ul className="flex flex-col gap-2.5 rounded bg-sunken px-4 py-3.5">
        <ExternalLinkItem href={SOURCE_URL}>Source code on GitHub</ExternalLinkItem>
        <ExternalLinkItem href={`${SOURCE_URL}/blob/main/LICENSE`}>
          License: GPL-3.0
        </ExternalLinkItem>
        <ExternalLinkItem href={THIRD_PARTY_LICENSES_URL}>Third-party licenses</ExternalLinkItem>
      </ul>

      <p className="text-help text-muted">
        Board: chessground by Lichess. Pieces: Tatiana by sadsnake1 (CC BY-NC-SA 4.0).
      </p>
    </Modal>
  );
}
