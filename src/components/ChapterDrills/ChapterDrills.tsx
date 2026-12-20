import { useId, useState } from 'react';

import { StartSessionButton } from '@/components/StartSessionButton/StartSessionButton';
import { exportDrill, removeDrill } from '@/core/pgn/edit';
import { ESessionType } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { useChapters } from '@/hooks/useChapters';
import { Alert } from '@/ui/Alert/Alert';
import { Button } from '@/ui/Button/Button';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { ConfirmDialog } from '@/ui/ConfirmDialog/ConfirmDialog';
import { IconButton } from '@/ui/IconButton/IconButton';
import { FileIcon, GraduationCapIcon, MoreIcon, PlayIcon, TrashIcon } from '@/ui/icons/icons';
import { Menu, MenuItem } from '@/ui/Menu/Menu';
import { useToast } from '@/ui/Toast/useToast';
import { cn } from '@/utils/cn';
import { downloadFile } from '@/utils/download-file';
import { formatCount } from '@/utils/format-count';

import { toDrillFileName } from './drill-file-name';
import { type IDrillRow, useDrillRows } from './useDrillRows';

export interface IChapterDrillsProps {
  /** The chapter whose drills to list. */
  chapter: IChapterRecord;
}

/** Explains why a change to the chapter could not be saved, for a toast. */
const describeSaveError = (error: unknown) => {
  if (error instanceof RepositoryError && error.code === ERepositoryErrorCode.StorageFull) {
    return 'Site storage is full.';
  }

  return 'Something went wrong. Try again.';
};

interface IDrillRowItemProps {
  /** The chapter the drill belongs to. Train and Learn start a session on it. */
  chapter: IChapterRecord;
  /** The drill to show. */
  row: IDrillRow;
  /** Whether the drill's checkbox is checked. */
  isSelected: boolean;
  /** False for a chapter's last drill, which can't be deleted. */
  canDelete: boolean;
  /** Called when the checkbox changes. */
  onSelectChange: (isSelected: boolean) => void;
  /** Called by Export PGN in the drill's menu. */
  onExport: () => void;
  /** Called by Delete in the drill's menu. The caller asks to confirm. */
  onDelete: () => void;
}

/** Shows one drill: its checkbox, name, length and moves, with Train, Learn and more actions. */
function DrillRowItem({
  chapter,
  row,
  isSelected,
  canDelete,
  onSelectChange,
  onExport,
  onDelete,
}: IDrillRowItemProps) {
  const drillKeys = [row.drill.key];

  return (
    <li className="flex items-center gap-4 border-t border-border py-3 pr-3 pl-5 first:border-t-0">
      <Checkbox
        aria-label={`Select ${row.name}`}
        checked={isSelected}
        onCheckedChange={onSelectChange}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate font-serif text-lead">{row.name}</span>
        <div className="flex min-w-0 items-baseline gap-2 text-help text-muted">
          <span className="flex-none">{formatCount(row.moveCount, 'move')}</span>
          <span aria-hidden="true" className="flex-none">
            ·
          </span>
          <p title={row.moves} className="m-0 min-w-0 truncate font-mono text-pgn-sm">
            {row.moves}
          </p>
        </div>
      </div>

      <div className="flex flex-none items-center gap-1">
        <StartSessionButton
          type={ESessionType.Train}
          chapters={[chapter]}
          drillKeys={drillKeys}
          trigger={
            <Button
              variant="secondary"
              size="small"
              icon={PlayIcon}
              aria-label={`Train ${row.name}`}
            >
              Train
            </Button>
          }
        />
        <StartSessionButton
          type={ESessionType.Learn}
          chapters={[chapter]}
          drillKeys={drillKeys}
          trigger={
            <Button
              variant="text"
              size="small"
              icon={GraduationCapIcon}
              aria-label={`Learn ${row.name}`}
            >
              Learn
            </Button>
          }
        />
        <Menu trigger={<IconButton icon={MoreIcon} aria-label={`More actions for ${row.name}`} />}>
          <MenuItem icon={FileIcon} onClick={onExport}>
            Export PGN
          </MenuItem>
          <MenuItem icon={TrashIcon} danger disabled={!canDelete} onClick={onDelete}>
            Delete drill…
          </MenuItem>
        </Menu>
      </div>
    </li>
  );
}

/**
 * Lists a chapter's drills, each with its moves, Train, Learn, Export PGN and Delete. Drills can
 * be checked and trained or learned together. The bar with those buttons stays in view while the
 * list scrolls.
 */
export function ChapterDrills({ chapter }: IChapterDrillsProps) {
  const headingId = useId();
  const toast = useToast();
  const { updateChapter } = useChapters();
  const { rows, error } = useDrillRows(chapter.pgn);
  const [selectedKeys, setSelectedKeys] = useState<ReadonlySet<string>>(() => new Set());
  // Kept after the dialog closes, so its text stays put while it fades out.
  const [deleting, setDeleting] = useState<IDrillRow | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Checked drills that are still in the chapter. A deleted or edited-away drill drops out.
  const checkedKeys = rows.map((row) => row.drill.key).filter((key) => selectedKeys.has(key));
  const isAllSelected = rows.length > 0 && checkedKeys.length === rows.length;
  const hasSelection = checkedKeys.length > 0;

  const setSelected = (keys: Iterable<string>, isSelected: boolean) => {
    setSelectedKeys((current) => {
      const next = new Set(current);

      for (const key of keys) {
        if (isSelected) next.add(key);
        else next.delete(key);
      }

      return next;
    });
  };

  const exportRow = (row: IDrillRow) => {
    try {
      const pgn = exportDrill(chapter.pgn, row.drill.key);
      downloadFile(toDrillFileName(chapter.name, row.drill), pgn, 'application/x-chess-pgn');
    } catch {
      toast.show({
        tone: 'error',
        title: 'The drill could not be exported.',
        description: 'Something went wrong. Try again.',
      });
    }
  };

  const deleteRow = async (row: IDrillRow) => {
    try {
      const result = await updateChapter(chapter.id, {
        pgn: removeDrill(chapter.pgn, row.drill.key),
      });

      if (!result.ok) throw new Error(result.pgnError.message);
    } catch (deleteError) {
      toast.show({
        tone: 'error',
        title: 'The drill could not be deleted.',
        description: describeSaveError(deleteError),
      });
    }
  };

  /** Labels Train or Learn selected, with the count once a drill is checked. */
  const formatSelectedLabel = (action: string) => {
    return hasSelection ? `${action} selected · ${checkedKeys.length}` : `${action} selected`;
  };

  // The bar closes the card on its own while there are no rows yet.
  const hasBody = error !== null || rows.length > 0;

  return (
    <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-3">
      <div className="flex min-h-9 items-center">
        <h2 id={headingId} className="text-title">
          Drills
        </h2>
      </div>

      <section aria-labelledby={headingId}>
        <div className="sticky top-(--header-height) z-10 -mt-3 bg-bg pt-3.25">
          <div
            className={cn(
              'flex flex-wrap items-center justify-between gap-3 border-[1.5px] border-border bg-surface py-3.5 pr-4 pl-5',
              hasBody ? 'rounded-t-lg border-b' : 'rounded-lg',
            )}
          >
            <Checkbox
              label={`${isAllSelected ? 'Deselect all' : 'Select all'} ${rows.length}`}
              checked={isAllSelected}
              mark="minus"
              disabled={rows.length === 0}
              onCheckedChange={() => {
                setSelected(
                  rows.map((row) => row.drill.key),
                  !isAllSelected,
                );
              }}
              className="min-h-11 font-semibold"
            />

            <div className="flex items-center gap-2">
              <StartSessionButton
                type={ESessionType.Learn}
                chapters={[chapter]}
                drillKeys={checkedKeys}
                trigger={
                  <Button
                    variant="text"
                    size="small"
                    icon={GraduationCapIcon}
                    disabled={!hasSelection}
                  >
                    {formatSelectedLabel('Learn')}
                  </Button>
                }
              />
              <StartSessionButton
                type={ESessionType.Train}
                chapters={[chapter]}
                drillKeys={checkedKeys}
                trigger={
                  <Button variant="secondary" size="small" icon={PlayIcon} disabled={!hasSelection}>
                    {formatSelectedLabel('Train')}
                  </Button>
                }
              />
            </div>
          </div>
        </div>

        {hasBody && (
          <div className="rounded-b-lg border-[1.5px] border-t-0 border-border bg-surface">
            {error ? (
              <div className="p-5">
                <Alert tone="error" role="alert" title="The drills could not be read">
                  {error}
                </Alert>
              </div>
            ) : (
              <ul className="m-0 list-none p-0">
                {rows.map((row) => (
                  <DrillRowItem
                    key={row.drill.key}
                    chapter={chapter}
                    row={row}
                    isSelected={selectedKeys.has(row.drill.key)}
                    canDelete={rows.length > 1}
                    onSelectChange={(isSelected) => setSelected([row.drill.key], isSelected)}
                    onExport={() => exportRow(row)}
                    onDelete={() => {
                      setDeleting(row);
                      setIsDeleteOpen(true);
                    }}
                  />
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Delete this drill?"
        confirmLabel="Delete drill"
        confirmIcon={TrashIcon}
        confirmTone="danger"
        onConfirm={() => {
          if (deleting) void deleteRow(deleting);
        }}
      >
        <div className="flex flex-col gap-1.5">
          <p className="m-0 truncate text-label uppercase">
            {chapter.name} · {deleting?.name}
          </p>
          <p className="m-0 rounded-[10px] bg-sunken px-3 py-2.5 font-mono text-pgn text-text">
            {deleting?.moves}
          </p>
        </div>
        <p>
          The line is removed from the chapter’s PGN. Moves it shares with other drills stay. This
          can’t be undone.
        </p>
      </ConfirmDialog>
    </div>
  );
}
