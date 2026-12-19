import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { Alert } from '@/ui/Alert/Alert';
import { Button } from '@/ui/Button/Button';

export interface IErrorPageProps {
  /** What went wrong. */
  error: unknown;
}

/** Tells whether the error means site storage cannot be used at all. */
const isStorageBlocked = (error: unknown) => {
  return error instanceof RepositoryError && error.code === ERepositoryErrorCode.Unavailable;
};

/**
 * A full page for an error the app cannot go on after, with Reload. Blocked site storage gets its
 * own message: Mainline cannot work without it.
 */
export function ErrorPage({ error }: IErrorPageProps) {
  const isBlocked = isStorageBlocked(error);

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl items-center px-6 py-8">
      <Alert
        tone="error"
        role="alert"
        className="w-full"
        title={isBlocked ? 'Site storage is blocked' : 'Something went wrong'}
      >
        <p>
          {isBlocked
            ? 'Mainline needs site storage to keep your chapters. Allow it in your browser settings and reload.'
            : 'Mainline could not go on. Reload the page to try again.'}
        </p>
        <Button className="mt-3" size="small" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </Alert>
    </main>
  );
}
