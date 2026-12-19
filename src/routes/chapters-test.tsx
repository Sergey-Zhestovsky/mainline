import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useMemo, useState, type SubmitEvent } from 'react';

import { parsePgn } from '@/core/pgn/pgn';
import {
  ESessionOrder,
  ESessionType,
  ETargetSide,
  type ISessionStartInput,
} from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import type { ISavedSessionProgress } from '@/data/session/session.types';
import { type IChapterInput, useChapters } from '@/hooks/useChapters';
import { useDevicePref } from '@/hooks/useDevicePref';
import { useIsChapterNameTaken } from '@/hooks/useIsChapterNameTaken';
import { useSessionProgress } from '@/hooks/useSessionProgress';
import { useTrainingSession } from '@/hooks/useTrainingSession';
import { Alert } from '@/ui/Alert/Alert';
import { Button } from '@/ui/Button/Button';
import { Card } from '@/ui/Card/Card';
import { ConfirmDialog } from '@/ui/ConfirmDialog/ConfirmDialog';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { SideChip } from '@/ui/SideChip/SideChip';
import { TextField } from '@/ui/TextField/TextField';

export const Route = createFileRoute('/chapters-test')({
  component: ChaptersTestPage,
});

const SIDE_OPTIONS = [
  { value: ETargetSide.White, label: 'White' },
  { value: ETargetSide.Black, label: 'Black' },
  { value: ETargetSide.Both, label: 'Both' },
];

const TYPE_OPTIONS = [
  { value: ESessionType.Train, label: 'Train' },
  { value: ESessionType.Learn, label: 'Learn' },
];

const ORDER_OPTIONS = [
  { value: ESessionOrder.Sequence, label: 'In order' },
  { value: ESessionOrder.Shuffle, label: 'Shuffle' },
];

const EMPTY_FORM: IChapterInput = { name: '', side: ETargetSide.White, pgn: '' };

/** Converts a failed repository call into a message for the page. */
const toErrorMessage = (error: unknown) => {
  if (!(error instanceof RepositoryError)) return 'Something went wrong.';

  switch (error.code) {
    case ERepositoryErrorCode.DuplicateName:
      return 'Another chapter already has this name.';
    case ERepositoryErrorCode.NotFound:
      return 'This chapter no longer exists.';
    case ERepositoryErrorCode.StorageFull:
      return 'Site storage is full.';
    default:
      return error.message;
  }
};

/** Formats how far a session got, such as "2 of 6 drills done". */
const formatProgress = ({ done, total }: ISavedSessionProgress) => {
  return `${done} of ${total} drills done`;
};

function ChaptersTestPage() {
  const navigate = useNavigate();
  const training = useTrainingSession();
  const savedProgress = useSessionProgress();
  const [sessionType, setSessionType] = useState(ESessionType.Train);
  const [order, setOrder] = useDevicePref('sessionOrder');
  const [sidePick, setSidePick] = useState(ETargetSide.White);
  const [pendingStart, setPendingStart] = useState<ISessionStartInput | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const { chapters, unreadableCount, isLoading, ...chapterActions } = useChapters();
  const [form, setForm] = useState<IChapterInput>(EMPTY_FORM);
  const [editing, setEditing] = useState<IChapterRecord | null>(null);
  const [pgnError, setPgnError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // An unreadable session is deleted at the root; until then it counts as none.
  const progress = typeof savedProgress === 'object' ? savedProgress : null;
  const isNameEmpty = form.name.trim() === '';
  const isNameTaken = useIsChapterNameTaken(form.name, editing?.id);
  const isNameUsed = isNameTaken === true;
  const nameError = isNameUsed ? 'Another chapter already has this name.' : null;

  // Import order, so a new chapter shows at the end of the list.
  const sortedChapters = useMemo(() => {
    return chapters.toSorted((a, b) => a.createdAt - b.createdAt);
  }, [chapters]);

  const updateForm = (patch: Partial<IChapterInput>) => {
    setForm((current) => ({ ...current, ...patch }));
    setSaveError(null);
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditing(null);
    setPgnError(null);
    setSaveError(null);
  };

  const startEditing = (chapter: IChapterRecord) => {
    setForm({ name: chapter.name, side: chapter.side, pgn: chapter.pgn });
    setEditing(chapter);
    setPgnError(null);
    setSaveError(null);
  };

  const save = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isNameEmpty || isNameTaken !== false) return;

    setIsSaving(true);

    try {
      // An edit sends the PGN only when it changed, so an unchanged one is not parsed again.
      const pgn = editing && form.pgn === editing.pgn ? undefined : form.pgn;
      const result = editing
        ? await chapterActions.updateChapter(editing.id, { name: form.name, side: form.side, pgn })
        : await chapterActions.importChapter(form);

      if (result.ok) resetForm();
      else setPgnError(result.pgnError.message);
    } catch (error) {
      setSaveError(toErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const remove = async (chapter: IChapterRecord) => {
    try {
      await chapterActions.removeChapter(chapter.id);
      if (editing?.id === chapter.id) resetForm();
    } catch (error) {
      setSaveError(toErrorMessage(error));
    }
  };

  /** Builds what a session on this chapter starts from; null, with the error shown, if it fails. */
  const buildStartInput = (chapter: IChapterRecord): ISessionStartInput | null => {
    const parsed = parsePgn(chapter.pgn);

    if (!parsed.ok) {
      setSessionError(`${chapter.name}: ${parsed.error.message}`);
      return null;
    }

    const sessionChapter = { ...chapter, drills: parsed.drills };
    return { type: sessionType, chapters: [sessionChapter], sidePick, order };
  };

  /** Starts a session, replacing any saved one, and opens it on the board. */
  const startNewSession = async (input: ISessionStartInput) => {
    try {
      await training.start(input);
    } catch (error) {
      setSessionError(toErrorMessage(error));
    }
  };

  /** Starts a session on the chapter, first asking to discard the saved one if there is one. */
  const requestStart = (chapter: IChapterRecord) => {
    setSessionError(null);
    const input = buildStartInput(chapter);
    if (!input) return;

    if (progress) setPendingStart(input);
    else void startNewSession(input);
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <h1 className="font-serif text-h2">Chapters test</h1>

      <section className="flex flex-col gap-4">
        <h2 className="text-title">Training</h2>

        {progress && (
          <Card className="flex items-center gap-4">
            <div className="flex flex-1 flex-col gap-1">
              <span className="text-title-sm">Session in progress</span>
              <span className="text-caption text-muted">{formatProgress(progress)}</span>
            </div>
            <Button size="small" onClick={() => void navigate({ to: '/board-test' })}>
              Continue session
            </Button>
          </Card>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <SegmentedControl
            aria-label="Session type"
            options={TYPE_OPTIONS}
            value={sessionType}
            onValueChange={setSessionType}
          />
          <SegmentedControl
            aria-label="Order"
            options={ORDER_OPTIONS}
            value={order}
            onValueChange={setOrder}
          />
          <SegmentedControl
            aria-label="Side to play in a Both chapter"
            options={SIDE_OPTIONS}
            value={sidePick}
            onValueChange={setSidePick}
          />
        </div>

        {sessionError && <Alert tone="error" title={sessionError} />}

        <ConfirmDialog
          open={pendingStart !== null}
          onOpenChange={(open) => {
            if (!open) setPendingStart(null);
          }}
          title="Start a new session?"
          confirmLabel="Start new"
          onConfirm={() => {
            if (pendingStart) void startNewSession(pendingStart);
            setPendingStart(null);
          }}
        >
          {progress && <p>{formatProgress(progress)}.</p>}
          <Alert
            tone="warning"
            className="mt-3"
            title="Your saved session will be discarded. Only one session is saved at a time."
          />
        </ConfirmDialog>
      </section>

      <form className="flex flex-col gap-4" onSubmit={(event) => void save(event)}>
        <h2 className="text-title">{editing ? `Edit “${editing.name}”` : 'Import a chapter'}</h2>

        <TextField
          label="Name"
          value={form.name}
          onValueChange={(name) => updateForm({ name })}
          error={nameError}
        />

        <div className="flex flex-col gap-2">
          <span className="text-label text-text uppercase">Side</span>
          <SegmentedControl
            aria-label="Side"
            options={SIDE_OPTIONS}
            value={form.side}
            onValueChange={(side) => updateForm({ side })}
          />
        </div>

        <TextField
          label="PGN"
          multiline
          rows={10}
          value={form.pgn}
          onValueChange={(pgn) => {
            updateForm({ pgn });
            setPgnError(null);
          }}
          error={pgnError}
        />

        {saveError && <Alert tone="error" title={saveError} />}

        <div className="flex gap-3">
          <Button type="submit" disabled={isSaving || isNameEmpty || isNameTaken !== false}>
            {editing ? 'Save changes' : 'Import'}
          </Button>
          {editing && (
            <Button type="button" variant="secondary" onClick={resetForm}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <section className="flex flex-col gap-3">
        <h2 className="text-title">
          Chapters {!isLoading && `(${chapters.length})`}
          {unreadableCount > 0 && `, ${unreadableCount} unreadable`}
        </h2>

        {isLoading && <p className="text-body text-muted">Loading…</p>}
        {!isLoading && chapters.length === 0 && (
          <p className="text-body text-muted">No chapters yet.</p>
        )}

        {sortedChapters.map((chapter) => (
          <Card key={chapter.id} className="flex items-center gap-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="truncate text-title-sm">{chapter.name}</span>
              <span className="text-caption text-muted">
                {chapter.drillCount} {chapter.drillCount === 1 ? 'line' : 'lines'} · updated{' '}
                {new Date(chapter.updatedAt).toLocaleString()}
              </span>
            </div>
            <SideChip side={chapter.side} />
            <Button
              size="small"
              disabled={savedProgress === undefined}
              onClick={() => requestStart(chapter)}
            >
              Start session
            </Button>
            <Button size="small" variant="secondary" onClick={() => startEditing(chapter)}>
              Edit
            </Button>
            <ConfirmDialog
              trigger={
                <Button size="small" variant="secondary" tone="danger">
                  Delete
                </Button>
              }
              title={`Delete “${chapter.name}”?`}
              confirmLabel="Delete"
              confirmTone="danger"
              onConfirm={() => void remove(chapter)}
            >
              The chapter and its PGN are deleted for good.
            </ConfirmDialog>
          </Card>
        ))}
      </section>
    </div>
  );
}
