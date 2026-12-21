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
import { Button } from '@/ui/Button/Button';
import {
  ArrowRightIcon,
  EyeIcon,
  FlagIcon,
  GraduationCapIcon,
  LightbulbIcon,
  RetryIcon,
  SkipForwardIcon,
} from '@/ui/icons/icons';

import { isDrillDone, isPracticing } from './training-session';

export interface ITrainingActionsProps {
  /** The session being played. */
  session: ISession;
  /** Its current attempt. */
  attempt: IAttempt;
  /** Applies what the user asks of the session. */
  dispatch: (action: TSessionAction) => void;
  /** Ends the session once every drill is done. */
  onFinish: () => void;
}

/** Names the next run of a drill being learned, for the button that starts it. */
const nameNextRun = ({ learn }: IAttempt) => {
  if (learn?.step !== ELearnStep.Practice) return 'Start practice';
  return learn.completedRuns === LEARN_PRACTICE_RUNS - 1 ? 'Final practice' : 'Practice again';
};

/** Shows the buttons that fit where the attempt stands. */
export function TrainingActions({ session, attempt, dispatch, onFinish }: ITrainingActionsProps) {
  const { phase, hint } = attempt;
  const isLearning = attempt.learn?.step === ELearnStep.Learning;
  const isWrong = phase === EAttemptPhase.Wrong;
  const isComplete = phase === EAttemptPhase.Complete;

  if (isDrillDone(attempt)) {
    const isLastTask = session.tasks.every((task) => task.done);

    return (
      <div className="flex flex-wrap gap-3">
        <Button
          variant="secondary"
          icon={RetryIcon}
          onClick={() => dispatch({ type: 'retryDrill' })}
        >
          Retry drill
        </Button>
        {isLastTask ? (
          <Button icon={FlagIcon} onClick={onFinish}>
            Finish session
          </Button>
        ) : (
          <Button icon={ArrowRightIcon} onClick={() => dispatch({ type: 'nextDrill' })}>
            Next drill
          </Button>
        )}
      </div>
    );
  }

  // After a wrong move, Hint first takes the wrong move back, since hints are for the move to play.
  const handleHint = () => {
    if (isWrong) dispatch({ type: 'retry' });
    dispatch({ type: 'hint' });
  };

  return (
    <div className="flex flex-wrap gap-3">
      {isComplete && (
        <Button onClick={() => dispatch({ type: 'continueLearning' })}>
          {nameNextRun(attempt)}
        </Button>
      )}
      {isWrong && (
        <Button
          variant="secondary"
          tone="danger"
          icon={RetryIcon}
          onClick={() => dispatch({ type: 'retry' })}
        >
          Retry
        </Button>
      )}
      {!isComplete && !isLearning && (
        <Button
          variant="secondary"
          icon={LightbulbIcon}
          disabled={phase === EAttemptPhase.AppToMove || hint?.level === EHintLevel.Arrow}
          onClick={handleHint}
        >
          {hint ? 'Show the move' : 'Hint'}
        </Button>
      )}
      {canStartLearning(session) && (
        <Button
          variant="secondary"
          icon={GraduationCapIcon}
          onClick={() => dispatch({ type: 'learn' })}
        >
          Learn
        </Button>
      )}
      {isPracticing(attempt) && (
        <>
          <Button
            variant="secondary"
            icon={EyeIcon}
            onClick={() => dispatch({ type: 'showAgain' })}
          >
            Show again
          </Button>
          <Button variant="text" icon={SkipForwardIcon} onClick={() => dispatch({ type: 'skip' })}>
            Skip
          </Button>
        </>
      )}
    </div>
  );
}
