import { useId, useState, type SubmitEvent } from 'react';

import { ETargetSide } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { useChapterNameCheck } from '@/hooks/useChapterNameCheck';
import { type IChapterInput, useChapters } from '@/hooks/useChapters';
import { Alert } from '@/ui/Alert/Alert';
import { Button } from '@/ui/Button/Button';
import { Card } from '@/ui/Card/Card';
import { PencilIcon } from '@/ui/icons/icons';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { SideChip } from '@/ui/SideChip/SideChip';
import { TextField } from '@/ui/TextField/TextField';

export interface IChapterDetailsProps {
  /** The chapter to show and edit. */
  chapter: IChapterRecord;
}

/** An error shown above the buttons when saving fails. */
interface ISaveError {
  /** The alert's title. */
  title: string;
  /** What to do about it. */
  text: string;
}

const SIDE_OPTIONS = [
  { value: ETargetSide.White, label: 'White' },
  { value: ETargetSide.Black, label: 'Black' },
  { value: ETargetSide.Both, label: 'Both' },
];

/** Converts a failed save into the error the form shows. */
const describeSaveError = (error: unknown): ISaveError => {
  if (error instanceof RepositoryError && error.code === ERepositoryErrorCode.DuplicateName) {
    return { title: 'Name already exists', text: 'Pick another name.' };
  }

  if (error instanceof RepositoryError && error.code === ERepositoryErrorCode.StorageFull) {
    return {
      title: 'Storage is full',
      text: 'Export a backup and delete chapters you no longer need.',
    };
  }

  return { title: 'The chapter could not be saved', text: 'Something went wrong. Try again.' };
};

interface IChapterEditFormProps {
  /** The chapter to edit. Its values fill the form. */
  chapter: IChapterRecord;
  /** Called when the form is saved or cancelled. */
  onClose: () => void;
}

/**
 * Edits a chapter's name, target side and PGN in place. Saving checks the PGN again, and a PGN
 * that can't be read is shown with its problem and not saved.
 */
function ChapterEditForm({ chapter, onClose }: IChapterEditFormProps) {
  const ids = useId();
  const { updateChapter } = useChapters();
  const [name, setName] = useState(chapter.name);
  const [side, setSide] = useState(chapter.side);
  const [pgn, setPgn] = useState(chapter.pgn);
  const [pgnError, setPgnError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<ISaveError | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const nameCheck = useChapterNameCheck(name, chapter.id);
  const canSave = nameCheck.isValid && pgn.trim() !== '' && !isSaving;

  const save = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSave) return;

    // Only what changed is saved, so an unchanged PGN isn't read again.
    const changes: Partial<IChapterInput> = {};
    if (name !== chapter.name) changes.name = name;
    if (side !== chapter.side) changes.side = side;
    if (pgn !== chapter.pgn) changes.pgn = pgn;

    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }

    setIsSaving(true);
    setPgnError(null);
    setSaveError(null);

    try {
      const result = await updateChapter(chapter.id, changes);

      if (result.ok) onClose();
      else setPgnError(result.pgnError.message);
    } catch (error) {
      setSaveError(describeSaveError(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void save(event)}>
      <TextField label="Title" value={name} onValueChange={setName} error={nameCheck.issue} />

      <div className="flex flex-col gap-2">
        <span id={`${ids}-side`} className="text-label text-text uppercase">
          Target side
        </span>
        <SegmentedControl
          aria-labelledby={`${ids}-side`}
          options={SIDE_OPTIONS}
          value={side}
          onValueChange={setSide}
          className="self-start"
        />
        <p className="m-0 pl-1 text-help text-muted">
          The side you play in training. The app plays the other side.
        </p>
      </div>

      <TextField
        label="PGN"
        multiline
        mono
        rows={16}
        value={pgn}
        onValueChange={setPgn}
        description="Saving re-checks the PGN and rebuilds the drill list."
        error={pgnError && `We couldn't read this PGN. ${pgnError} Fix the text and try again.`}
      />

      {saveError && (
        <Alert tone="error" role="alert" title={saveError.title}>
          {saveError.text}
        </Alert>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="text" size="small" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="small" disabled={!canSave}>
          Save
        </Button>
      </div>
    </form>
  );
}

/**
 * Shows a chapter's title, target side and PGN. Edit turns the card into a form that changes them
 * in place.
 */
export function ChapterDetails({ chapter }: IChapterDetailsProps) {
  const headingId = useId();
  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className="flex min-w-0 flex-[0_1_380px] flex-col gap-3">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 id={headingId} className="text-title">
          Chapter details
        </h2>
        {!isEditing && (
          <Button
            variant="secondary"
            size="small"
            icon={PencilIcon}
            onClick={() => setIsEditing(true)}
          >
            Edit
          </Button>
        )}
      </div>

      <Card render={<section aria-labelledby={headingId} />}>
        {isEditing ? (
          <ChapterEditForm chapter={chapter} onClose={() => setIsEditing(false)} />
        ) : (
          <dl className="m-0 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <dt className="text-label text-muted uppercase">Title</dt>
              <dd className="m-0 text-body-lg wrap-break-word">{chapter.name}</dd>
            </div>
            <div className="flex flex-col gap-1.5">
              <dt className="text-label text-muted uppercase">Target side</dt>
              <dd className="m-0">
                <SideChip side={chapter.side} />
              </dd>
            </div>
            <div className="flex flex-col gap-1.5">
              <dt className="text-label text-muted uppercase">PGN</dt>
              <dd className="m-0">
                <pre className="m-0 max-h-87.5 overflow-auto rounded bg-sunken p-3.5 font-mono text-pgn whitespace-pre-wrap text-text">
                  {chapter.pgn}
                </pre>
              </dd>
            </div>
          </dl>
        )}
      </Card>
    </div>
  );
}
