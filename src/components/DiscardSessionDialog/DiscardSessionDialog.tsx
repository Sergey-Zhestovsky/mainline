import { useState } from 'react';

import type { ISavedSessionProgress } from '@/data/session/session.types';
import { Alert } from '@/ui/Alert/Alert';
import { ConfirmDialog } from '@/ui/ConfirmDialog/ConfirmDialog';

export interface IDiscardSessionDialogProps {
  /** How far the saved session got. Null keeps the dialog closed. */
  savedProgress: ISavedSessionProgress | null;
  /** Called when the user agrees to discard it and start the new session. */
  onConfirm: () => void;
  /** Called when the user keeps the saved session. */
  onCancel: () => void;
}

/**
 * Warns that starting a new session discards the saved one, since only one is saved at a time.
 */
export function DiscardSessionDialog({
  savedProgress,
  onConfirm,
  onCancel,
}: IDiscardSessionDialogProps) {
  // Kept after it closes, so the text doesn't change while the dialog fades out.
  const [shownProgress, setShownProgress] = useState(savedProgress);
  if (savedProgress && savedProgress !== shownProgress) setShownProgress(savedProgress);

  return (
    <ConfirmDialog
      open={savedProgress !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      title="Start a new session?"
      confirmLabel="Start new"
      onConfirm={onConfirm}
    >
      {shownProgress && (
        <p>
          Your saved session: {shownProgress.done} of {shownProgress.total} drills done.
        </p>
      )}
      <Alert
        tone="warning"
        title="Your saved session will be discarded. Only one session is saved at a time."
      />
    </ConfirmDialog>
  );
}
