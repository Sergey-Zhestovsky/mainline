import { Button } from '@/ui/Button/Button';
import { ConfirmDialog } from '@/ui/ConfirmDialog/ConfirmDialog';
import { FlagIcon } from '@/ui/icons/icons';

export interface ISessionBarProps {
  /** The drill being played, counted from 1. */
  drillNumber: number;
  /** The number of drills done. */
  doneCount: number;
  /** The number of drills in the session. */
  drillCount: number;
  /** Ends the session after the user confirms it. */
  onEnd: () => void;
}

/** Shows how far the session got above the board, with End session. */
export function SessionBar({ drillNumber, doneCount, drillCount, onEnd }: ISessionBarProps) {
  return (
    <div className="flex min-h-11 items-center gap-4">
      <span className="text-caption whitespace-nowrap text-muted">
        Drill {drillNumber} of {drillCount}
      </span>
      <div
        role="progressbar"
        aria-label="Session progress"
        aria-valuemin={0}
        aria-valuemax={drillCount}
        aria-valuenow={doneCount}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-chip"
      >
        <div
          className="h-full bg-accent transition-[width] duration-500 ease-out motion-reduce:transition-none"
          style={{ width: `${(doneCount / drillCount) * 100}%` }}
        />
      </div>

      <ConfirmDialog
        trigger={
          <Button variant="text" size="small" icon={FlagIcon}>
            End session
          </Button>
        }
        title="End this session?"
        cancelLabel="Keep training"
        confirmLabel="End session"
        confirmTone="danger"
        onConfirm={onEnd}
      >
        Your progress in this session will be discarded: {doneCount} of {drillCount} drills done.
      </ConfirmDialog>
    </div>
  );
}
