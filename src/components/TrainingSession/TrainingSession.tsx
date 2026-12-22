import { useEffect, useState } from 'react';

import { Board } from '@/components/Board/Board';
import type { ISession } from '@/core/training/types';
import { buildSessionProgress } from '@/core/training/view';
import { ERepositoryErrorCode, type RepositoryError } from '@/data/errors';
import { usePlayTrainingSession } from '@/hooks/usePlayTrainingSession';
import { useSettings } from '@/hooks/useSettings';
import { useTrainingSession } from '@/hooks/useTrainingSession';
import { Alert } from '@/ui/Alert/Alert';
import { Button } from '@/ui/Button/Button';
import { Card } from '@/ui/Card/Card';
import { FlagIcon } from '@/ui/icons/icons';
import { useToast } from '@/ui/Toast/useToast';
import { formatCount } from '@/utils/format-count';

import { SessionBar } from './SessionBar';
import { TrainingPanel } from './TrainingPanel';

/**
 * Checks if a failed save gets a toast. A session taken over by another tab and blocked site
 * storage get a full message of their own instead.
 */
const isToastedSaveError = (error: RepositoryError) => {
  return (
    error.code !== ERepositoryErrorCode.SessionConflict &&
    error.code !== ERepositoryErrorCode.Unavailable
  );
};

/** Converts a failed save into a toast's title and text. */
const describeSaveError = (error: RepositoryError) => {
  if (error.code === ERepositoryErrorCode.StorageFull) {
    return {
      title: 'Storage is full',
      description: 'Export a backup and delete chapters you no longer need.',
    };
  }

  return {
    title: 'The session could not be saved',
    description: 'Something went wrong. Try again.',
  };
};

export interface ITrainingSessionProps {
  /** The session as it is saved now. */
  initial: ISession;
}

/**
 * Plays a saved session on the board, saving it after every move, until the user ends or finishes
 * it. The board takes the screen's height, and the drill panel sits beside it, or below it on a
 * narrow screen.
 */
export function TrainingSession({ initial }: ITrainingSessionProps) {
  const { session, dispatch, saveError, isTakenOver } = usePlayTrainingSession(initial);
  const { settings } = useSettings();
  const { end } = useTrainingSession();
  const toast = useToast();

  // The error changes only when saves start to fail, or fail in a new way, so the user is told
  // once and not on every move.
  useEffect(() => {
    if (!saveError || !isToastedSaveError(saveError)) return;
    toast.show({ tone: 'error', ...describeSaveError(saveError) });
  }, [saveError, toast]);

  // Skip on the last drill ends the session and leaves no attempt. The board and the panel keep
  // showing the last one, locked, with every drill now done.
  const [lastPlayed, setLastPlayed] = useState(session.currentAttempt ? session : null);
  if (session.currentAttempt && session !== lastPlayed) setLastPlayed(session);

  const isSessionDone = !session.currentAttempt;
  const shown = isSessionDone && lastPlayed ? { ...lastPlayed, tasks: session.tasks } : session;
  const attempt = shown.currentAttempt;
  const progress = buildSessionProgress(shown);
  const doneCount = session.tasks.filter((task) => task.done).length;

  const handleEnd = () => {
    void end();
  };

  // With site storage gone, no later move can be saved. ErrorPage handles this type of error.
  if (saveError?.code === ERepositoryErrorCode.Unavailable) {
    throw saveError;
  }

  if (isTakenOver) {
    return (
      <div className="flex w-full flex-col px-6 pt-6 pb-12 lg:px-12">
        <Alert tone="warning" title="Session open in another tab">
          <p>This session continues in another tab.</p>
          <Button className="mt-3" size="small" onClick={() => window.location.reload()}>
            Reload
          </Button>
        </Alert>
      </div>
    );
  }

  // A session saved after its last drill was skipped opens with no board left to show.
  if (!attempt || !progress) {
    return (
      <div className="mx-auto flex w-full max-w-115 flex-col px-6 pt-6 pb-12">
        <Card className="flex flex-col items-start gap-5">
          <Alert className="self-stretch" tone="success" title="Session complete">
            All {formatCount(session.tasks.length, 'drill')} done.
          </Alert>
          <Button icon={FlagIcon} onClick={handleEnd}>
            Finish session
          </Button>
        </Card>
      </div>
    );
  }

  return (
    // The page is a size container, so the board can take the width the panel leaves. It is as big
    // as it fits: no wider than that width and no taller than the screen under the header. 132px is
    // the page's top and bottom padding, the progress bar and the gap below it.
    <div className="@container flex w-full flex-col gap-4 px-6 pt-6 pb-12 [--gap:--spacing(6)] lg:px-12 lg:[--gap:--spacing(10)]">
      <div className="flex items-stretch justify-center gap-(--gap)">
        <section
          aria-label="Board"
          className="flex w-[min(calc(100cqw-500px-var(--gap)),calc(100dvh-var(--header-height)-132px))] flex-none flex-col gap-4 self-start"
        >
          <Board
            attempt={attempt}
            onAction={dispatch}
            isLocked={isSessionDone}
            animationSpeed={settings.animation}
            showMoveHints={settings.moveHints}
            playSounds={settings.sound}
          />
          <SessionBar
            drillNumber={progress.drillNumber}
            doneCount={doneCount}
            drillCount={progress.drillCount}
            onEnd={handleEnd}
          />
        </section>
        <TrainingPanel
          session={shown}
          attempt={attempt}
          isSessionDone={isSessionDone}
          dispatch={dispatch}
          showComments={settings.comments}
          onFinish={handleEnd}
        />
      </div>
    </div>
  );
}
