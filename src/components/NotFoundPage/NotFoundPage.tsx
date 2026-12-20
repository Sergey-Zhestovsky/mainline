import { Link } from '@tanstack/react-router';

import { Button } from '@/ui/Button/Button';
import { ArrowLeftIcon, SearchOffIcon } from '@/ui/icons/icons';
import { StatusCard } from '@/ui/StatusCard/StatusCard';

/** Says that nothing is at the address, under the app's header, and leads to Chapters. */
export function NotFoundPage() {
  return (
    <div className="mx-auto flex w-full max-w-300 flex-1 flex-col px-6 pt-12 pb-16 md:px-12">
      <StatusCard icon={SearchOffIcon} title="Page not found" headingLevel={1} className="my-auto">
        <p className="max-w-130 text-body-lg text-muted">
          There is nothing at this address. The link may be mistyped, or the chapter it pointed to
          was deleted.
        </p>
        <Button icon={ArrowLeftIcon} nativeButton={false} render={<Link to="/" />}>
          Go to Chapters
        </Button>
      </StatusCard>
      {/* Takes spare height up to the header's, so the card centers on the window. It shrinks to
          nothing on a short screen, so the page never scrolls sooner. */}
      <div aria-hidden="true" className="max-h-18 grow" />
    </div>
  );
}
