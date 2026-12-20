import { useEffect, useState } from 'react';

import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { Button } from '@/ui/Button/Button';
import { CheckIcon, CopyIcon, RetryIcon, WarningIcon } from '@/ui/icons/icons';
import { Logo } from '@/ui/Logo/Logo';
import { StatusCard } from '@/ui/StatusCard/StatusCard';
import { NEW_ISSUE_URL } from '@/utils/source-links';

import { formatErrorDetails } from './error-details';

export interface IErrorPageProps {
  /** What went wrong. */
  error: unknown;
}

/** How long the Copy button says Copied, in milliseconds. */
const COPIED_MS = 2000;

/** Tells whether the error means site storage cannot be used at all. */
const isStorageBlocked = (error: unknown) => {
  return error instanceof RepositoryError && error.code === ERepositoryErrorCode.Unavailable;
};

interface IErrorDetailsProps {
  /** The text to show and copy. */
  details: string;
}

/** Shows the error's details in a box, with a button that copies them for a bug report. */
function ErrorDetails({ details }: IErrorDetailsProps) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  const copyDetails = async () => {
    try {
      await navigator.clipboard.writeText(details);
      setIsCopied(true);
    } catch {
      // The clipboard can be refused. The text is still there to select and copy by hand.
    }
  };

  return (
    <div className="mt-3 w-full max-w-160 rounded border border-border bg-sunken text-left">
      <div className="flex items-center justify-between gap-3 border-b border-border py-2.5 pr-3 pl-4">
        <p className="text-body text-muted">Error details</p>
        <Button
          variant="text"
          size="small"
          icon={isCopied ? CheckIcon : CopyIcon}
          onClick={() => void copyDetails()}
        >
          {isCopied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <pre className="max-h-40 overflow-auto px-4 py-3 font-mono text-pgn-sm wrap-anywhere whitespace-pre-wrap text-text">
        {details}
      </pre>
    </div>
  );
}

/**
 * A full page for an error the app cannot go on after, with Reload. It has only the app name on
 * top, since the rest of the header may be what failed. A crash shows the error's details to
 * copy into a bug report. Blocked site storage gets its own message: Mainline cannot work without
 * it, and it is not a bug.
 */
export function ErrorPage({ error }: IErrorPageProps) {
  const isBlocked = isStorageBlocked(error);
  const [details] = useState(() => formatErrorDetails(error, navigator.userAgent, new Date()));

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text">
      <header className="sticky top-0 z-20 flex items-center border-b border-border bg-bg px-6 py-3.5 md:px-12">
        <a
          href={import.meta.env.BASE_URL}
          className="inline-flex min-h-11 items-center gap-3 rounded-sm text-text no-underline select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
        >
          <Logo />
          <span className="pt-0.5 font-serif text-h3">Mainline</span>
        </a>
      </header>

      <main className="mx-auto flex w-full max-w-300 flex-1 flex-col px-6 pt-12 pb-16 md:px-12">
        <StatusCard
          role="alert"
          icon={WarningIcon}
          tone="error"
          title={isBlocked ? 'Site storage is blocked' : 'Something went wrong'}
          headingLevel={1}
          className="my-auto"
        >
          <p className="max-w-140 text-body-lg text-muted">
            {isBlocked
              ? 'Mainline needs site storage to keep your chapters. Allow it in your browser settings and reload.'
              : 'Mainline hit an unexpected error and stopped. Your chapters and drills are saved on this device, so reloading is safe.'}
          </p>
          <Button icon={RetryIcon} onClick={() => window.location.reload()}>
            Reload
          </Button>

          {!isBlocked && (
            <>
              <ErrorDetails details={details} />
              <p className="text-help text-muted">
                If it happens again,{' '}
                <a
                  href={NEW_ISSUE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="text-link underline underline-offset-2 hover:opacity-75 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
                >
                  report the problem on GitHub
                </a>{' '}
                and paste these details.
              </p>
            </>
          )}
        </StatusCard>
        {/* Takes spare height up to the header's, so the card centers on the window. It shrinks to
            nothing on a short screen, so the page never scrolls sooner. */}
        <div aria-hidden="true" className="max-h-18 grow" />
      </main>
    </div>
  );
}
