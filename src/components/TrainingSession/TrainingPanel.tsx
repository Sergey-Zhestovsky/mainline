import type { ComponentType } from 'react';

import {
  EAttemptPhase,
  ELearnStep,
  type IAttempt,
  type ISession,
  type TSessionAction,
} from '@/core/training/types';
import { buildSessionProgress, findMoveComments } from '@/core/training/view';
import { Alert, type TAlertTone } from '@/ui/Alert/Alert';
import { Card } from '@/ui/Card/Card';
import { GraduationCapIcon, HandIcon, type IIconProps } from '@/ui/icons/icons';
import { SideChip } from '@/ui/SideChip/SideChip';
import { formatCount } from '@/utils/format-count';

import { MoveCommentNote } from './MoveCommentNote';
import { MoveList } from './MoveList';
import {
  buildMoveRows,
  describeMoveProgress,
  describeStatus,
  getCurrentDrill,
  nameDrill,
  nameSide,
  type TStatusTone,
} from './training-session';
import { TrainingActions } from './TrainingActions';

export interface ITrainingPanelProps {
  /** The session being played. */
  session: ISession;
  /** Its current attempt. */
  attempt: IAttempt;
  /** Every drill is done, though the attempt shown isn't. It ends after a skip on the last drill. */
  isSessionDone?: boolean;
  /** Applies what the user asks of the session. */
  dispatch: (action: TSessionAction) => void;
  /** Shows the author's comments. The learning step shows them either way. */
  showComments: boolean;
  /** Ends the session once every drill is done. */
  onFinish: () => void;
}

/** The alert style and icon of each status tone. Learning steps share the warning style. */
const STATUS_ALERTS: Record<TStatusTone, { tone: TAlertTone; icon?: ComponentType<IIconProps> }> = {
  info: { tone: 'info', icon: HandIcon },
  success: { tone: 'success' },
  error: { tone: 'error' },
  hint: { tone: 'hint' },
  learn: { tone: 'warning', icon: GraduationCapIcon },
};

/**
 * Shows the drill beside the board: its name, the side and move, what to do now, the author's
 * comments, the moves played and the buttons for the next step.
 */
export function TrainingPanel({
  session,
  attempt,
  isSessionDone = false,
  dispatch,
  showComments,
  onFinish,
}: ITrainingPanelProps) {
  const progress = buildSessionProgress(session)!;
  const status = isSessionDone
    ? {
        tone: 'success' as const,
        title: 'Session complete',
        text: `All ${formatCount(session.tasks.length, 'drill')} done.`,
      }
    : describeStatus(session, attempt);
  const alert = STATUS_ALERTS[status.tone];
  const title = nameDrill(progress);
  const isLearning = attempt.learn?.step === ELearnStep.Learning;
  const comments = showComments || isLearning ? findMoveComments(session) : [];
  const isPending =
    !isSessionDone &&
    (attempt.phase === EAttemptPhase.UserToMove || attempt.phase === EAttemptPhase.Wrong);
  const sans = getCurrentDrill(session, attempt)
    .plies.slice(0, attempt.played.length)
    .map((ply) => ply.san);

  return (
    <Card
      flush
      render={<aside aria-label="Drill" />}
      className="relative min-h-120 w-125 flex-none"
    >
      <div className="absolute inset-0 flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-2.5">
          <h1 title={title} className="my-[-0.2em] truncate py-[0.2em] font-serif text-h3">
            {title}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <SideChip side={progress.side}>You play {nameSide(progress.side)}</SideChip>
            <span className="inline-flex items-center rounded-full border border-transparent bg-chip px-2.75 py-1.25 text-caption whitespace-nowrap text-text">
              {describeMoveProgress(progress)}
            </span>
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto">
          <Alert tone={alert.tone} icon={alert.icon} title={status.title}>
            {status.text}
          </Alert>
          {comments.map((comment) => (
            <MoveCommentNote key={`${comment.moveNumber}${comment.side}`} comment={comment} />
          ))}
        </div>
        <div className="flex flex-none flex-col gap-5">
          <MoveList rows={buildMoveRows(attempt.startFen, sans, isPending)} />
          <TrainingActions
            session={session}
            attempt={attempt}
            isSessionDone={isSessionDone}
            dispatch={dispatch}
            onFinish={onFinish}
          />
        </div>
      </div>
    </Card>
  );
}
