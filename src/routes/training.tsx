import { createFileRoute, redirect } from '@tanstack/react-router';

import { TrainingSession } from '@/components/TrainingSession/TrainingSession';
import { sessionRepository } from '@/data/repositories';

export const Route = createFileRoute('/training')({
  loader: {
    // Without a saved session there is nothing to play, so go back Home.
    handler: async () => {
      const { session } = await sessionRepository.load();
      if (!session) throw redirect({ to: '/' });
      return session;
    },
    // Wait for the fresh session instead of showing a cached one first. The page reads the
    // session only once, so a cached copy would stay on screen and could overwrite newer moves.
    staleReloadMode: 'blocking',
  },
  // Every visit reads the session again, since it may have changed in another tab.
  shouldReload: true,
  // load() deletes a corrupt session, so it must not run just because a link was hovered.
  preload: false,
  component: TrainingPage,
});

/** Plays the saved session. */
function TrainingPage() {
  return <TrainingSession initial={Route.useLoaderData()} />;
}
