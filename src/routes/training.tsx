import { createFileRoute, redirect } from '@tanstack/react-router';

import { sessionRepository } from '@/data/repositories';

export const Route = createFileRoute('/training')({
  loader: {
    // The page has one URL, for the saved session; without one there is nothing to play.
    handler: async () => {
      const { session } = await sessionRepository.load();
      if (!session) throw redirect({ to: '/' });
      return session;
    },
    // Wait for the fresh session instead of showing a cached one first. The page reads the
    // session only once, so a cached copy would stay on screen and could overwrite newer moves.
    staleReloadMode: 'blocking',
  },
  // Every visit reads the session again: it may have been played or ended in another tab.
  shouldReload: true,
  // load() deletes a corrupt session, so it must not run just because a link was hovered.
  preload: false,
  component: TrainingPage,
});

/** Will play the saved session. For now it only marks where the board goes. */
function TrainingPage() {
  return (
    <div className="mx-auto flex w-full max-w-300 flex-col gap-2 px-6 py-12 md:px-12">
      <h1 className="font-serif text-h1">Training</h1>
      <p className="text-body-lg text-muted">The board for your session will be here.</p>
    </div>
  );
}
