import { createFileRoute, redirect } from '@tanstack/react-router';

import { Board } from '@/components/Board/Board';
import { ESide, type IDrill } from '@/core/pgn/types';
import { isLearnDone } from '@/core/training/attempt';
import { LEARN_PRACTICE_RUNS } from '@/core/training/constants';
import { canStartLearning } from '@/core/training/session';
import {
  EAttemptPhase,
  EHintLevel,
  ELearnStep,
  type IAttempt,
  type ISession,
  type TSessionAction,
} from '@/core/training/types';
import {
  buildHintView,
  buildSessionProgress,
  findMoveComments,
  type IHintView,
  type IMoveComment,
} from '@/core/training/view';
import { sessionRepository } from '@/data/repositories';
import { usePlayTrainingSession } from '@/hooks/usePlayTrainingSession';
import { useTrainingSession } from '@/hooks/useTrainingSession';
import { Alert } from '@/ui/Alert/Alert';
import { Button } from '@/ui/Button/Button';
import { ConfirmDialog } from '@/ui/ConfirmDialog/ConfirmDialog';
import { SideChip } from '@/ui/SideChip/SideChip';
import { cn } from '@/utils/cn';

// The board test page stands in for the Training page until that page is built.
export const Route = createFileRoute('/board-test')({
  loader: {
    // Without a saved session there is nothing to play, so go back to the chapters.
    handler: async () => {
      const { session } = await sessionRepository.load();
      if (!session) throw redirect({ to: '/chapters-test' });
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
  component: BoardTestPage,
});

const STATUS: Record<EAttemptPhase, string> = {
  [EAttemptPhase.UserToMove]: 'Your move.',
  [EAttemptPhase.AppToMove]: 'Opponent is moving…',
  [EAttemptPhase.Wrong]: 'Wrong move. Click the board or Retry.',
  [EAttemptPhase.Complete]: 'Drill complete.',
};

/** Finds the drill of the first candidate task. The candidates share every move played so far. */
const getCurrentDrill = (session: ISession): IDrill => {
  return session.tasks[session.currentAttempt!.candidateTasks[0]!]!.drill;
};

/** Lists the drill's moves with their numbers: played ones in green, the next one highlighted. */
function DrillMoves({ drill, played }: { drill: IDrill; played: number }) {
  // The FEN's last field is the number of the first move. A drill that starts with Black's move
  // counts as if White's move came before it.
  const firstNumber = Number(drill.startFen.split(' ')[5]) || 1;
  const offset = drill.plies[0]?.color === ESide.Black ? 1 : 0;

  return (
    <ol aria-label="Drill moves" className="flex flex-wrap content-start gap-1 text-pgn">
      {drill.plies.map((ply, index) => {
        const moveNumber = firstNumber + Math.floor((index + offset) / 2);
        const isWhite = ply.color === ESide.White;
        let label = '';
        if (isWhite) label = `${moveNumber}.`;
        else if (index === 0) label = `${moveNumber}...`;

        return (
          <li
            key={index}
            className={cn(
              'rounded-sm px-1',
              index < played && 'text-ok-text',
              index === played && 'bg-accent font-semibold text-on-accent',
            )}
          >
            {label && <span className="mr-0.5 text-muted">{label}</span>}
            {ply.san}
          </li>
        );
      })}
    </ol>
  );
}

interface IAttemptPanelProps {
  session: ISession;
  dispatch: (action: TSessionAction) => void;
}

/** Shows the author's comment under the move it belongs to, such as "White · 6.Be3". */
function MoveCommentNote({ comment }: { comment: IMoveComment }) {
  const side = comment.side === ESide.White ? 'White' : 'Black';
  const dots = comment.side === ESide.White ? '.' : '...';

  return (
    <div className="flex flex-col gap-1 rounded-xl bg-sunken px-4 py-3.5">
      <p className="text-caption text-muted">
        {side} · {comment.moveNumber}
        {dots}
        {comment.san}
      </p>
      <p className="text-body">{comment.text}</p>
    </div>
  );
}

/** Words the hint: the piece first, then the whole move. */
const describeHint = (hint: IHintView) => {
  if (hint.level === EHintLevel.Piece) {
    return `Move the ${hint.piece}. Click Hint again to see the full move.`;
  }

  return `Play ${hint.san}.`;
};

/** Names the next run of a drill being learned, for the button that starts it. */
const nameNextRun = ({ learn }: IAttempt) => {
  if (learn?.step !== ELearnStep.Practice) return 'Start practice';
  return learn.completedRuns === LEARN_PRACTICE_RUNS - 1 ? 'Final practice' : 'Practice again';
};

/** Words what the user is to do now, for the status line. */
const describeStatus = (attempt: IAttempt, hint: IHintView | null) => {
  const { learn, phase } = attempt;
  const runs = LEARN_PRACTICE_RUNS;

  if (phase === EAttemptPhase.Wrong) return STATUS[phase];

  if (learn?.step === ELearnStep.Learning) {
    if (phase === EAttemptPhase.Complete) return 'Learning step done. Now practice the line.';
    return `Learning step. Play the arrow move. Every move of yours is shown; then you practice the line ${runs} times.`;
  }

  if (learn && !isLearnDone(attempt)) {
    if (phase === EAttemptPhase.Complete) return `Practice ${learn.completedRuns} of ${runs} done.`;
    if (hint) return describeHint(hint);
    return `Practice ${learn.completedRuns + 1} of ${runs}. Play the line from memory. Wrong moves and hints don't reset the count.`;
  }

  return hint ? describeHint(hint) : STATUS[phase];
};

/** Shows where the session stands, the end-of-drill buttons and the line to play. */
function AttemptPanel({ session, dispatch }: IAttemptPanelProps) {
  const attempt = session.currentAttempt;
  const progress = buildSessionProgress(session);
  if (!attempt || !progress) return null;

  const comments = findMoveComments(session);
  const hint = buildHintView(attempt);
  const { learn, phase } = attempt;
  const isLearning = learn?.step === ELearnStep.Learning;
  const isPracticing = learn?.step === ELearnStep.Practice && !isLearnDone(attempt);
  const isDrillDone = phase === EAttemptPhase.Complete && isLearnDone(attempt);
  const isLastTask = session.tasks.every((task) => task.done);
  const lines = progress.lineCount > 1 ? ` · ${progress.lineCount} lines possible` : '';
  const { minMoveCount, maxMoveCount } = progress;
  const moveCount =
    minMoveCount === maxMoveCount ? `${maxMoveCount}` : `${minMoveCount}–${maxMoveCount}`;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-title-sm">
        Drill {progress.drillNumber} of {progress.drillCount}
        {progress.chapterName && ` · ${progress.chapterName}`}
        {lines}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-caption">You play</span>
        <SideChip side={progress.side} />
        <span className="rounded-full bg-chip px-2.5 py-1.25 text-caption">
          Move {progress.moveNumber} of {moveCount}
        </span>
      </div>
      <p role="status" className="text-body">
        {describeStatus(attempt, hint)}
      </p>
      {comments.map((comment) => (
        <MoveCommentNote key={`${comment.moveNumber}${comment.side}`} comment={comment} />
      ))}
      <div className="flex flex-wrap gap-2">
        {phase === EAttemptPhase.UserToMove && !isLearning && (
          <Button
            variant="secondary"
            disabled={hint?.level === EHintLevel.Arrow}
            onClick={() => dispatch({ type: 'hint' })}
          >
            Hint
          </Button>
        )}
        {canStartLearning(session) && (
          <Button variant="secondary" onClick={() => dispatch({ type: 'learn' })}>
            Learn
          </Button>
        )}
        {phase === EAttemptPhase.Wrong && (
          <Button variant="secondary" onClick={() => dispatch({ type: 'retry' })}>
            Retry
          </Button>
        )}
        {isPracticing && (
          <>
            <Button variant="secondary" onClick={() => dispatch({ type: 'showAgain' })}>
              Show again
            </Button>
            <Button variant="secondary" onClick={() => dispatch({ type: 'skip' })}>
              Skip
            </Button>
          </>
        )}
        {phase === EAttemptPhase.Complete && !isLearnDone(attempt) && (
          <Button onClick={() => dispatch({ type: 'continueLearning' })}>
            {nameNextRun(attempt)}
          </Button>
        )}
        {isDrillDone && (
          <>
            <Button variant="secondary" onClick={() => dispatch({ type: 'retryDrill' })}>
              Retry drill
            </Button>
            <Button onClick={() => dispatch({ type: 'nextDrill' })}>
              {isLastTask ? 'Finish' : 'Next drill'}
            </Button>
          </>
        )}
      </div>
      <DrillMoves drill={getCurrentDrill(session)} played={attempt.played.length} />
    </div>
  );
}

/** Plays the saved session, saving it after every move, until the user ends or finishes it. */
function BoardTestPage() {
  const initial = Route.useLoaderData();
  const { session, dispatch, saveError, isTakenOver } = usePlayTrainingSession(initial);
  const { end } = useTrainingSession();
  const isComplete = !session.currentAttempt;
  const doneCount = session.tasks.filter((task) => task.done).length;

  if (isTakenOver) {
    return (
      <div className="mx-auto flex max-w-300 flex-col gap-4 p-4">
        <Alert tone="warning" title="Session open in another tab">
          <p>This session continues in another tab.</p>
          <Button className="mt-3" size="small" onClick={() => window.location.reload()}>
            Reload
          </Button>
        </Alert>
      </div>
    );
  }

  if (isComplete) {
    return (
      <div className="mx-auto flex max-w-300 flex-col items-start gap-3 p-4">
        <p role="status" className="text-body">
          Session complete: {session.tasks.length} drills played.
        </p>
        <Button onClick={() => void end()}>Finish</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-300 flex-col gap-4 p-4">
      {saveError && <Alert tone="error" title="The session could not be saved." />}
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="w-full max-w-240">
          <Board attempt={session.currentAttempt!} onAction={dispatch} />
        </div>
        <div className="flex flex-col gap-4 md:w-64">
          <AttemptPanel session={session} dispatch={dispatch} />
          <ConfirmDialog
            trigger={
              <Button variant="secondary" tone="danger" className="self-start">
                End session
              </Button>
            }
            title="End this session?"
            cancelLabel="Keep training"
            confirmLabel="End session"
            confirmTone="danger"
            onConfirm={() => void end()}
          >
            Your progress in this session will be discarded: {doneCount} of {session.tasks.length}{' '}
            drills done.
          </ConfirmDialog>
        </div>
      </div>
    </div>
  );
}
