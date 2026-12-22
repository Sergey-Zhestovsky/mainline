import type { ReactNode } from 'react';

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
import { AutoHeight } from '@/ui/AutoHeight/AutoHeight';
import { Button } from '@/ui/Button/Button';
import {
  ArrowRightIcon,
  EyeIcon,
  FlagIcon,
  GraduationCapIcon,
  LightbulbIcon,
  PlayIcon,
  RetryIcon,
  SkipForwardIcon,
} from '@/ui/icons/icons';

import { isDrillDone, isPracticing } from './training-session';

export interface ITrainingActionsProps {
  /** The session being played. */
  session: ISession;
  /** Its current attempt. */
  attempt: IAttempt;
  /** Every drill is done, though the attempt shown isn't. Only Finish session is left. */
  isSessionDone?: boolean;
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
export function TrainingActions({
  session,
  attempt,
  isSessionDone = false,
  dispatch,
  onFinish,
}: ITrainingActionsProps) {
  const { phase, hint } = attempt;
  const isLearning = attempt.learn?.step === ELearnStep.Learning;
  const isWrong = phase === EAttemptPhase.Wrong;
  const isComplete = phase === EAttemptPhase.Complete;
  const isDrillComplete = isDrillDone(attempt);
  const isLastTask = session.tasks.every((task) => task.done);

  // After a wrong move, Hint first takes the wrong move back, since hints are for the move to play.
  const handleHint = () => {
    if (isWrong) dispatch({ type: 'retry' });
    dispatch({ type: 'hint' });
  };

  let mainAction: ReactNode = null;

  if (isDrillComplete || isSessionDone) {
    mainAction = isLastTask ? (
      <Button key="finish" size="large" icon={FlagIcon} className="w-full" onClick={onFinish}>
        Finish session
      </Button>
    ) : (
      <Button
        key="nextDrill"
        size="large"
        icon={ArrowRightIcon}
        className="w-full"
        onClick={() => dispatch({ type: 'nextDrill' })}
      >
        Next drill
      </Button>
    );
  } else if (isComplete) {
    mainAction = (
      <Button
        key="continueLearning"
        size="large"
        icon={PlayIcon}
        className="w-full"
        onClick={() => dispatch({ type: 'continueLearning' })}
      >
        {nameNextRun(attempt)}
      </Button>
    );
  } else if (isWrong) {
    mainAction = (
      <Button
        key="retry"
        size="large"
        tone="danger"
        icon={RetryIcon}
        className="w-full"
        onClick={() => dispatch({ type: 'retry' })}
      >
        Retry
      </Button>
    );
  }

  const canHint = !isComplete && !isLearning;
  const canLearn = canStartLearning(session);
  const canPractice = isPracticing(attempt);
  const hasOtherActions = !isSessionDone && (isDrillComplete || canHint || canLearn || canPractice);

  const otherActions = isDrillComplete ? (
    <Button
      key="retryDrill"
      variant="text"
      icon={RetryIcon}
      className="w-full"
      onClick={() => dispatch({ type: 'retryDrill' })}
    >
      Retry drill
    </Button>
  ) : (
    <>
      {canHint && (
        <Button
          key="hint"
          variant="text"
          icon={LightbulbIcon}
          disabled={phase === EAttemptPhase.AppToMove || hint?.level === EHintLevel.Arrow}
          onClick={handleHint}
        >
          {hint ? 'Show the move' : 'Hint'}
        </Button>
      )}
      {canLearn && (
        <Button
          key="learn"
          variant="text"
          icon={GraduationCapIcon}
          onClick={() => dispatch({ type: 'learn' })}
        >
          Learn
        </Button>
      )}
      {canPractice && (
        <>
          <Button
            key="showAgain"
            variant="text"
            icon={EyeIcon}
            onClick={() => dispatch({ type: 'showAgain' })}
          >
            Show again
          </Button>
          <Button
            key="skip"
            variant="text"
            icon={SkipForwardIcon}
            onClick={() => dispatch({ type: 'skip' })}
          >
            Skip
          </Button>
        </>
      )}
    </>
  );

  return (
    <div className="flex flex-col">
      <AutoHeight anchor="bottom">
        {mainAction && <div className="pb-4">{mainAction}</div>}
      </AutoHeight>
      <AutoHeight>
        {hasOtherActions && (
          <div className="flex flex-wrap justify-center gap-2">{otherActions}</div>
        )}
      </AutoHeight>
    </div>
  );
}
