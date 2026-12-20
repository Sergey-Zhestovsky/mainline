import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { Alert } from '@/ui/Alert/Alert';
import { ConfirmDialog } from '@/ui/ConfirmDialog/ConfirmDialog';
import { TrashIcon } from '@/ui/icons/icons';
import { formatCount } from '@/utils/format-count';

export interface IDeleteChapterDialogProps {
  /**
   * The chapter to delete. Keep it set after the dialog closes, so its text stays put while it
   * fades out.
   */
  chapter: IChapterRecord | null;
  /** Whether the dialog is open. */
  open: boolean;
  /** Called when it opens or closes. */
  onOpenChange: (open: boolean) => void;
  /** Called when the user confirms. The caller deletes the chapter. */
  onConfirm: (chapter: IChapterRecord) => void;
}

/**
 * Asks the user to confirm deleting a chapter. It names the chapter and its drill count, and warns
 * that the delete can't be undone.
 */
export function DeleteChapterDialog({
  chapter,
  open,
  onOpenChange,
  onConfirm,
}: IDeleteChapterDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete "${chapter?.name}"?`}
      confirmLabel="Delete chapter"
      confirmIcon={TrashIcon}
      confirmTone="danger"
      onConfirm={() => {
        if (chapter) onConfirm(chapter);
      }}
    >
      <p>
        The chapter and its{' '}
        <strong className="text-text">{formatCount(chapter?.drillCount ?? 0, 'drill')}</strong> will
        be deleted from this device.
      </p>
      <Alert tone="error" title="This can’t be undone">
        Export the chapter as PGN first if you may need it again.
      </Alert>
    </ConfirmDialog>
  );
}
