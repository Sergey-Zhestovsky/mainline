import { useRef, useState } from 'react';

import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { DEFAULT_SETTINGS } from '@/data/settings/settings.schema';
import type { ISettings } from '@/data/settings/settings.types';
import { useChapters } from '@/hooks/useChapters';
import { useSettings } from '@/hooks/useSettings';
import { Alert } from '@/ui/Alert/Alert';
import { Button } from '@/ui/Button/Button';
import { ConfirmDialog } from '@/ui/ConfirmDialog/ConfirmDialog';
import { ArchiveIcon, DownloadIcon, UploadIcon, WarningIcon } from '@/ui/icons/icons';
import { Menu, MenuItem } from '@/ui/Menu/Menu';
import { useToast } from '@/ui/Toast/useToast';

import { useBackup } from './useBackup';
import {
  EBackupErrorCode,
  type IBackupContent,
  type IBackupError,
  type TBackupReadResult,
} from './useBackup.types';

/** What a restore would delete from this device that the backup doesn't bring back. */
interface IRestoreLoss {
  /** The chapters the lists show. */
  chapterCount: number;
  /** Stored chapters that can't be read; the restore deletes them too. */
  unreadableCount: number;
  /** Whether any setting differs from its default, so the user changed it. */
  hasChangedSettings: boolean;
}

/** A backup waiting for the user to confirm the restore, and what it would delete. */
interface IPendingRestore {
  content: IBackupContent;
  loss: IRestoreLoss;
}

/** The file types the file picker offers for a backup. */
const BACKUP_FILE_TYPES = '.json,application/json';

const SOMETHING_WENT_WRONG = 'Something went wrong. Try again.';

/** Writes a count with its noun, such as "1 chapter" or "12 chapters". */
const formatCount = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

/** Tells whether any setting differs from its default. */
const hasChangedSettings = (settings: ISettings) => {
  const keys = Object.keys(DEFAULT_SETTINGS) as (keyof ISettings)[];
  return keys.some((key) => settings[key] !== DEFAULT_SETTINGS[key]);
};

/** Tells whether the restore would delete nothing: no chapters, readable or not, and no settings. */
const isNothingLost = (loss: IRestoreLoss) => {
  return loss.chapterCount === 0 && loss.unreadableCount === 0 && !loss.hasChangedSettings;
};

/** Explains why a backup file can't be restored. */
const describeReadError = (error: IBackupError) => {
  switch (error.code) {
    case EBackupErrorCode.NotBackup:
      return 'This file is not a Mainline backup.';
    case EBackupErrorCode.NewerVersion:
      return 'It was made by a newer version of Mainline. Update the app, then try again.';
    case EBackupErrorCode.DuplicateName:
      return `Two chapters are named "${error.chapterName}". Rename one, then try again.`;

    case EBackupErrorCode.InvalidChapter: {
      const chapter = error.chapterName
        ? `Chapter ${error.position}, "${error.chapterName}",`
        : `Chapter ${error.position}`;
      return [`${chapter} can't be read.`, error.problem].filter(Boolean).join(' ');
    }
  }
};

/** Converts a failed restore into a toast's title and text. */
const describeRestoreError = (error: unknown) => {
  if (error instanceof RepositoryError && error.code === ERepositoryErrorCode.StorageFull) {
    return {
      title: 'Storage is full',
      description: 'Export a backup and delete chapters you no longer need.',
    };
  }

  return { title: 'The backup could not be restored', description: SOMETHING_WENT_WRONG };
};

/**
 * The header's Backup menu. Export saves every chapter and the settings as a JSON file. Import
 * reads a backup, then asks before it replaces anything the user would lose: chapters, chapters
 * that can't be read, or changed settings. With nothing to lose, it restores at once.
 */
export function BackupMenu() {
  const { exportBackup, readBackup, restoreBackup } = useBackup();
  const { chapters, unreadableCount, isLoading } = useChapters();
  const { settings } = useSettings();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  // The backup waiting for the user to confirm the replace. Kept after it closes, so the dialog's
  // text doesn't change while it fades out.
  const [pending, setPending] = useState<IPendingRestore | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const saveBackup = async () => {
    try {
      await exportBackup();
    } catch {
      toast.show({
        tone: 'error',
        title: 'The backup could not be exported',
        description: SOMETHING_WENT_WRONG,
      });
    }
  };

  const restore = async (content: IBackupContent) => {
    try {
      await restoreBackup(content);
      toast.show({
        tone: 'success',
        title: 'Backup restored',
        description: `${formatCount(content.chapters.length, 'chapter')} and your settings.`,
      });
    } catch (error) {
      toast.show({ tone: 'error', ...describeRestoreError(error) });
    }
  };

  /** Reads the chosen file. With nothing to lose, it restores at once; otherwise it asks. */
  const openFile = async (file: File) => {
    let text: string;

    try {
      text = await file.text();
    } catch {
      toast.show({
        tone: 'error',
        title: 'The file could not be read',
        description: SOMETHING_WENT_WRONG,
      });
      return;
    }

    let result: TBackupReadResult;

    try {
      result = await readBackup(text);
    } catch {
      // The PGN parser failed, not the backup itself.
      toast.show({
        tone: 'error',
        title: 'The backup could not be read',
        description: SOMETHING_WENT_WRONG,
      });
      return;
    }

    if (!result.ok) {
      toast.show({
        tone: 'error',
        title: 'The backup can’t be restored',
        description: describeReadError(result.error),
      });
      return;
    }

    const loss: IRestoreLoss = {
      chapterCount: chapters.length,
      unreadableCount,
      hasChangedSettings: hasChangedSettings(settings),
    };

    // Until the list has loaded, there may be chapters to lose, so it asks.
    if (!isLoading && isNothingLost(loss)) {
      await restore(result.content);
      return;
    }

    setPending({ content: result.content, loss });
    setIsConfirmOpen(true);
  };

  const backupCount = pending?.content.chapters.length ?? 0;
  const loss = pending?.loss;
  const hasChapters = (loss?.chapterCount ?? 0) > 0;

  return (
    <>
      <Menu
        trigger={
          <Button variant="text" icon={ArchiveIcon}>
            Backup
          </Button>
        }
        className="w-60"
      >
        <MenuItem
          icon={DownloadIcon}
          disabled={chapters.length === 0}
          onClick={() => void saveBackup()}
        >
          Export backup
        </MenuItem>
        <MenuItem icon={UploadIcon} onClick={() => inputRef.current?.click()}>
          Import backup
        </MenuItem>
      </Menu>

      <input
        ref={inputRef}
        type="file"
        accept={BACKUP_FILE_TYPES}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Cleared, so choosing the same file again still fires a change.
          event.target.value = '';
          if (file) void openFile(file);
        }}
      />

      <ConfirmDialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title={
          hasChapters
            ? `Replace your ${formatCount(loss?.chapterCount ?? 0, 'chapter')} with ${backupCount} from the backup?`
            : `Restore ${formatCount(backupCount, 'chapter')} from the backup?`
        }
        confirmLabel="Replace"
        confirmIcon={UploadIcon}
        confirmTone="danger"
        onConfirm={() => {
          if (pending) void restore(pending.content);
        }}
      >
        {hasChapters && (
          <p>
            All chapters and drills on this device will be replaced by the{' '}
            <strong className="text-text">{formatCount(backupCount, 'chapter')}</strong> in the
            backup.
          </p>
        )}
        {(loss?.unreadableCount ?? 0) > 0 && (
          <p>
            <strong className="text-text">
              {formatCount(loss?.unreadableCount ?? 0, 'chapter')}
            </strong>{' '}
            that could not be read will be deleted.
          </p>
        )}
        {loss?.hasChangedSettings && (
          <p>Your settings will be replaced by the ones in the backup.</p>
        )}
        {hasChapters && (
          <Alert tone="warning" icon={WarningIcon} title="This can’t be undone">
            Export a backup first if you may need your current chapters again.
          </Alert>
        )}
      </ConfirmDialog>
    </>
  );
}
