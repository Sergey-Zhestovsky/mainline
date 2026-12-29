import { Link } from '@tanstack/react-router';
import { useId, useRef, useState, type ReactElement } from 'react';

import { describeDrillEnd } from '@/core/pgn/notation';
import { pgnParser } from '@/core/pgn/pgn-parser';
import type { IDrill } from '@/core/pgn/types';
import { ETargetSide } from '@/core/training/types';
import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { useChapterNameCheck } from '@/hooks/useChapterNameCheck';
import { useChapters } from '@/hooks/useChapters';
import { Alert } from '@/ui/Alert/Alert';
import { Button } from '@/ui/Button/Button';
import { ExternalLinkIcon, RetryIcon, WarningIcon } from '@/ui/icons/icons';
import { Modal, ModalClose } from '@/ui/Modal/Modal';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { TextField } from '@/ui/TextField/TextField';
import { formatCount } from '@/utils/format-count';

import { findDuplicateChapters, formatOverlap, type IDuplicateChapter } from './duplicates';
import { PgnDropZone } from './PgnDropZone';

export interface IImportChapterDialogProps {
  /** The button that opens the dialog, such as `<Button>Add chapter</Button>`. */
  trigger: ReactElement;
}

/** The import's step: waiting for PGN, showing why it can't be read, or ready to save. */
type TImportStep =
  | { kind: 'paste' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; drills: IDrill[]; duplicates: IDuplicateChapter[] };

/** What reading a PGN gives: the step to show, and the chapter name its headers suggest. */
interface IReadOutcome {
  step: TImportStep;
  name: string;
  /** The text read from a file, to show in the PGN field. Undefined for pasted text. */
  pgn?: string;
}

/** An error shown above the footer when saving fails. */
interface ISaveError {
  title: string;
  text: string;
}

const SIDE_OPTIONS = [
  { value: ETargetSide.White, label: 'White' },
  { value: ETargetSide.Black, label: 'Black' },
  { value: ETargetSide.Both, label: 'Both' },
];

/** How many drills the list shows before "and N more". */
const SHOWN_DRILL_COUNT = 4;
/** How many of a drill's last numbered moves its row shows. */
const DRILL_END_MOVE_COUNT = 2;
/** The placeholder text in the PGN field, showing a short game. */
const PGN_PLACEHOLDER = '[Event "My repertoire"]\n1. e4 c5 2. Nf3 d6 3. d4 cxd4 ...';
/** The problem shown when the PGN could not be parsed at all, such as when the worker failed. */
const READ_FAILED_MESSAGE = 'Something went wrong while reading it. Try again.';

/** The problem shown when a dropped or chosen file can't be opened, such as after it was moved. */
const FILE_FAILED_MESSAGE = 'The file could not be opened. Choose it again, or paste its text.';

/** Builds the error step for a PGN the parser refused, with what to do about it. */
const buildPgnErrorStep = (problem: string): TImportStep => {
  return { kind: 'error', message: `${problem} Fix the text and try again.` };
};

/** Converts a failed save into the error the dialog shows. */
const describeSaveError = (error: unknown): ISaveError => {
  if (error instanceof RepositoryError && error.code === ERepositoryErrorCode.StorageFull) {
    return {
      title: 'Storage is full',
      text: 'Export a backup and delete chapters you no longer need.',
    };
  }

  return {
    title: 'The chapter could not be saved',
    text: 'Something went wrong. Try again.',
  };
};

interface IDuplicatesAlertProps {
  duplicates: IDuplicateChapter[];
}

/** Lists the saved chapters that already hold most of the new PGN's lines. */
function DuplicatesAlert({ duplicates }: IDuplicatesAlertProps) {
  return (
    <Alert tone="warning" icon={WarningIcon} title="Possible duplicates">
      <p className="m-0 mb-4">You can still save. Matching lines stay in both chapters.</p>
      <ul className="m-0 flex list-none flex-col gap-3 p-0 text-body">
        {duplicates.map(({ chapter, overlap }) => (
          <li key={chapter.id} className="flex min-w-0 items-start gap-8">
            <span className="flex min-w-0 flex-auto flex-col">
              <strong title={chapter.name} className="truncate font-semibold text-text">
                {chapter.name}
              </strong>
              <span className="text-muted">{formatOverlap(overlap)} of lines already saved</span>
            </span>
            <Link
              to="/chapters/$chapterId"
              params={{ chapterId: chapter.id }}
              target="_blank"
              rel="noopener"
              className="inline-flex flex-none items-center gap-1 rounded-sm text-title-sm text-text underline hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
            >
              View chapter
              <span className="sr-only"> {chapter.name} (opens in a new tab)</span>
              <ExternalLinkIcon size={14} className="flex-none" />
            </Link>
          </li>
        ))}
      </ul>
    </Alert>
  );
}

interface IDrillListProps {
  drills: IDrill[];
}

/** Shows the first drills the PGN gives, each by its last moves, and how many more there are. */
function DrillList({ drills }: IDrillListProps) {
  // "and 1 more" takes a row of its own, so the last drill is shown in its place.
  const shown = drills.length > SHOWN_DRILL_COUNT + 1 ? drills.slice(0, SHOWN_DRILL_COUNT) : drills;
  const hiddenCount = drills.length - shown.length;

  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-label text-text uppercase">Drills ({drills.length})</p>
      <ul className="m-0 list-none divide-y divide-border rounded border border-border bg-sunken p-0">
        {shown.map((drill, index) => {
          const end = describeDrillEnd(drill, DRILL_END_MOVE_COUNT);

          return (
            <li key={index} className="flex justify-between gap-3 px-3.5 py-2.5 text-body">
              <span className="min-w-0">
                {end.isCut && '… '}
                {end.text}
              </span>
              <span className="whitespace-nowrap text-muted">
                {formatCount(end.moveCount, 'move')}
              </span>
            </li>
          );
        })}
        {hiddenCount > 0 && (
          <li className="px-3.5 py-2.5 text-body text-muted">and {hiddenCount} more</li>
        )}
      </ul>
    </div>
  );
}

/**
 * Shows the dialog that imports a chapter from PGN text or a .pgn file. It reads the PGN first.
 * If that fails, it shows why. Otherwise it shows the drills found, saved chapters with mostly the
 * same lines, and fields for the chapter's name and side.
 */
export function ImportChapterDialog({ trigger }: IImportChapterDialogProps) {
  const ids = useId();
  const { importChapter, findChaptersWithLines } = useChapters();
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<TImportStep>({ kind: 'paste' });
  const [pgn, setPgn] = useState('');
  const [name, setName] = useState('');
  const [side, setSide] = useState(ETargetSide.Both);
  const [isReading, setIsReading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<ISaveError | null>(null);
  // The read in progress, so one that finishes after the dialog closed and reopened is ignored.
  const readRef = useRef<Promise<IReadOutcome> | null>(null);

  const nameCheck = useChapterNameCheck(name);
  const canSave = nameCheck.isValid && !isSaving;

  const reset = () => {
    readRef.current = null;
    setStep({ kind: 'paste' });
    setPgn('');
    setName('');
    setSide(ETargetSide.Both);
    setIsReading(false);
    setIsSaving(false);
    setSaveError(null);
  };

  const changeOpen = (open: boolean) => {
    if (open) reset();
    setIsOpen(open);
  };

  /**
   * Parses the PGN and finds the saved chapters that hold the same lines. Sets no state and never
   * throws. A failure comes back as the error step.
   */
  const loadPgn = async (text: string): Promise<IReadOutcome> => {
    try {
      const result = await pgnParser.processPgn(text);
      if (!result.ok) return { step: buildPgnErrorStep(result.error.message), name: '' };

      const lineKeys = result.drills.map((drill) => drill.key);
      const matches = await findChaptersWithLines(lineKeys);
      const duplicates = findDuplicateChapters(lineKeys, matches);

      return {
        step: { kind: 'ready', drills: result.drills, duplicates },
        name: result.name ?? '',
      };
    } catch {
      return { step: { kind: 'error', message: READ_FAILED_MESSAGE }, name: '' };
    }
  };

  /** Opens a dropped or chosen file and reads its PGN. Never fails, like loadPgn. */
  const loadFile = async (file: File): Promise<IReadOutcome> => {
    let text: string;

    try {
      text = await file.text();
    } catch {
      return { step: { kind: 'error', message: FILE_FAILED_MESSAGE }, name: '' };
    }

    return { ...(await loadPgn(text)), pgn: text };
  };

  /** Reads pasted text or a file, then shows what failed or what will be saved. */
  const readPgn = async (source: string | File) => {
    const read = typeof source === 'string' ? loadPgn(source) : loadFile(source);
    readRef.current = read;
    setIsReading(true);

    const outcome = await read;
    if (readRef.current !== read) return;

    readRef.current = null;
    if (outcome.pgn !== undefined) setPgn(outcome.pgn);
    setStep(outcome.step);
    setName(outcome.name);
    setIsReading(false);
  };

  const save = async () => {
    setIsSaving(true);
    setSaveError(null);

    try {
      const result = await importChapter({ name, side, pgn });

      // On success the dialog stays in its saving state while it closes. Otherwise the name check
      // would find the chapter just saved and show "already exists" during the close animation.
      if (result.ok) {
        setIsOpen(false);
        return;
      }

      setStep(buildPgnErrorStep(result.pgnError.message));
    } catch (error) {
      setSaveError(describeSaveError(error));
    }

    setIsSaving(false);
  };

  return (
    <Modal
      open={isOpen}
      onOpenChange={changeOpen}
      trigger={trigger}
      title="Import a PGN"
      // Once the PGN is read, a stray click outside would lose the name and side picked.
      disablePointerDismissal={step.kind === 'ready'}
      footer={
        <>
          <ModalClose>
            <Button variant="secondary">Cancel</Button>
          </ModalClose>
          {step.kind === 'paste' && (
            <Button disabled={pgn.trim() === '' || isReading} onClick={() => void readPgn(pgn)}>
              Continue
            </Button>
          )}
          {step.kind === 'error' && (
            <Button
              icon={RetryIcon}
              disabled={pgn.trim() === '' || isReading}
              onClick={() => void readPgn(pgn)}
            >
              Try again
            </Button>
          )}
          {step.kind === 'ready' && (
            <Button disabled={!canSave} onClick={() => void save()}>
              Save chapter
            </Button>
          )}
        </>
      }
    >
      {step.kind === 'error' && (
        <Alert tone="error" role="alert" title="We couldn't read this PGN">
          {step.message}
        </Alert>
      )}

      {step.kind !== 'ready' && (
        <>
          <TextField
            label="PGN text"
            multiline
            mono
            rows={9}
            placeholder={PGN_PLACEHOLDER}
            value={pgn}
            onValueChange={setPgn}
            disabled={isReading}
            aria-invalid={step.kind === 'error' || undefined}
            description="One game per file. Variations, comments and arrows are kept."
          />
          <PgnDropZone disabled={isReading} onFile={(file) => void readPgn(file)} />
        </>
      )}

      {step.kind === 'ready' && (
        <>
          <Alert tone="success" title={`${formatCount(step.drills.length, 'drill')} found`}>
            Name the chapter and pick your side to save it.
          </Alert>

          <TextField
            label={
              <>
                Chapter name{' '}
                <span aria-hidden="true" className="text-bad-text">
                  *
                </span>
              </>
            }
            required
            value={name}
            onValueChange={setName}
            // The name was valid when saving began. While it saves, the check can see the new chapter.
            error={isSaving ? null : nameCheck.issue}
          />

          <div className="flex flex-col gap-2">
            <span id={`${ids}-side`} className="text-label text-text uppercase">
              Target side{' '}
              <span aria-hidden="true" className="text-bad-text">
                *
              </span>
            </span>
            <SegmentedControl
              aria-labelledby={`${ids}-side`}
              options={SIDE_OPTIONS}
              value={side}
              onValueChange={setSide}
              className="self-start"
            />
            <p className="m-0 pl-1 text-help text-muted">
              The side you play. The app plays the other side.
            </p>
          </div>

          {step.duplicates.length > 0 && <DuplicatesAlert duplicates={step.duplicates} />}

          <DrillList drills={step.drills} />

          {saveError && (
            <Alert tone="error" role="alert" title={saveError.title}>
              {saveError.text}
            </Alert>
          )}
        </>
      )}
    </Modal>
  );
}
