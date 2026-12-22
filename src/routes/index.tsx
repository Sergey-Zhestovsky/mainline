import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react';
import * as v from 'valibot';

import {
  EChapterSort,
  type IChapterListQuery,
  listChapters,
} from '@/components/ChapterList/chapter-list';
import { ChapterCards } from '@/components/ChapterList/ChapterCards';
import { ChapterTable } from '@/components/ChapterList/ChapterTable';
import { DeleteChapterDialog } from '@/components/DeleteChapterDialog/DeleteChapterDialog';
import { ImportChapterDialog } from '@/components/ImportChapterDialog/ImportChapterDialog';
import { StartSessionProvider } from '@/components/StartSession/StartSessionProvider';
import { StartSessionTrigger } from '@/components/StartSession/StartSessionTrigger';
import { ESessionType, ETargetSide } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { EHomeView } from '@/data/device-prefs/device-prefs.types';
import { describeStorageError } from '@/data/errors';
import { useChapters } from '@/hooks/useChapters';
import { useDevicePref } from '@/hooks/useDevicePref';
import { useHeightVariable } from '@/hooks/useHeightVariable';
import { useIsStuck } from '@/hooks/useIsStuck';
import { Button } from '@/ui/Button/Button';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import {
  CheckIcon,
  CloseIcon,
  FileIcon,
  GridIcon,
  PlayIcon,
  PlusIcon,
  SearchOffIcon,
  SortIcon,
  TableIcon,
} from '@/ui/icons/icons';
import { Menu, MenuItem } from '@/ui/Menu/Menu';
import { SearchInput } from '@/ui/SearchInput/SearchInput';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { StatusCard } from '@/ui/StatusCard/StatusCard';
import { useToast } from '@/ui/Toast/useToast';
import { cn } from '@/utils/cn';
import { downloadFile, toFileName } from '@/utils/download-file';
import { formatCount } from '@/utils/format-count';

const SIDE_FILTERS = ['all', ETargetSide.White, ETargetSide.Black, ETargetSide.Both] as const;
const DEFAULT_QUERY: IChapterListQuery = { q: '', side: 'all', sort: EChapterSort.Newest };

// A missing or unknown value falls back to its default, so an old or edited link still opens.
const searchSchema = v.object({
  q: v.fallback(v.optional(v.string(), DEFAULT_QUERY.q), DEFAULT_QUERY.q),
  side: v.fallback(v.optional(v.picklist(SIDE_FILTERS), DEFAULT_QUERY.side), DEFAULT_QUERY.side),
  sort: v.fallback(v.optional(v.enum(EChapterSort), DEFAULT_QUERY.sort), DEFAULT_QUERY.sort),
});

export const Route = createFileRoute('/')({
  validateSearch: searchSchema,
  // Defaults stay out of the URL, so plain Home is just "/".
  search: { middlewares: [stripSearchParams(DEFAULT_QUERY)] },
  component: HomePage,
});

const SIDE_FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: ETargetSide.White, label: 'White' },
  { value: ETargetSide.Black, label: 'Black' },
  { value: ETargetSide.Both, label: 'Both' },
] as const;

const VIEW_OPTIONS = [
  { 'value': EHomeView.Table, 'icon': TableIcon, 'aria-label': 'Table view' },
  { 'value': EHomeView.Cards, 'icon': GridIcon, 'aria-label': 'Card view' },
] as const;

const SORT_LABELS: Record<EChapterSort, string> = {
  [EChapterSort.NameAsc]: 'Name A–Z',
  [EChapterSort.NameDesc]: 'Name Z–A',
  [EChapterSort.Newest]: 'Newest first',
  [EChapterSort.Oldest]: 'Oldest first',
};

/** Prompts the user to import a first PGN, while there are no chapters. */
function EmptyChapters() {
  return (
    <StatusCard icon={FileIcon} title="Import Your First Chapter">
      <p className="max-w-130 text-body-lg text-muted">
        Paste or drop a PGN with your repertoire. Every line becomes a drill you replay from memory,
        move by move.
      </p>
      <ImportChapterDialog trigger={<Button icon={PlusIcon}>Add chapter</Button>} />
      <ol className="mt-4 flex flex-wrap justify-center gap-x-10 gap-y-3 text-body text-muted">
        <li>
          <strong className="text-text">1.</strong> Import a PGN
        </li>
        <li>
          <strong className="text-text">2.</strong> Pick the side you play
        </li>
        <li>
          <strong className="text-text">3.</strong> Train over the board
        </li>
      </ol>
    </StatusCard>
  );
}

/** Explains why the search and side filter hide every chapter. */
const describeNoMatch = (q: string, side: IChapterListQuery['side']) => {
  const name = q.trim();
  const sideLabel = SIDE_FILTER_OPTIONS.find((option) => option.value === side)?.label;
  const tip = 'Clear the search or pick another side.';

  if (name && side !== 'all') {
    return `None of your ${sideLabel} chapters has “${name}” in its name. ${tip}`;
  }

  if (name) return `No chapter name contains “${name}”. ${tip}`;
  return `You have no ${sideLabel} chapters yet. ${tip}`;
};

interface INoMatchingChaptersProps {
  /** The search and side filter that hide every chapter. */
  query: IChapterListQuery;
  /** Empties the search and shows every side again. */
  onClearFilters: () => void;
}

/** Says that no chapter fits the search and side filter, and offers to clear both. */
function NoMatchingChapters({ query, onClearFilters }: INoMatchingChaptersProps) {
  return (
    <StatusCard role="status" icon={SearchOffIcon} size="small" title="No chapters match">
      <p className="max-w-120 text-body text-muted">{describeNoMatch(query.q, query.side)}</p>
      <Button variant="secondary" icon={CloseIcon} onClick={onClearFilters} className="mt-1">
        Clear search
      </Button>
    </StatusCard>
  );
}

interface ITitleRowProps {
  /** The buttons beside the title. */
  children: ReactNode;
}

/**
 * Shows the page title and its buttons. The row sticks below the app header, and the title
 * shrinks while it is stuck. The table's header row sticks below it.
 */
function TitleRow({ children }: ITitleRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const isStuck = useIsStuck(rowRef);
  useHeightVariable(rowRef, '--title-row-height');

  return (
    <div
      ref={rowRef}
      className="sticky top-(--header-height) z-15 -my-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 bg-bg py-3"
    >
      <h1
        className={cn(
          'h-14.5 origin-left font-serif text-h1 leading-14.5 transition-transform duration-200 motion-reduce:transition-none',
          isStuck && 'scale-[calc(38/48)]',
        )}
      >
        Chapters
      </h1>
      {children}
    </div>
  );
}

/** Lists the chapters, with search, side filter and sort, and starts sessions on them. */
function HomePage() {
  const query = Route.useSearch();
  const navigate = Route.useNavigate();
  const toast = useToast();
  const { chapters, isLoading, removeChapter } = useChapters();
  const [view, setView] = useDevicePref('homeView');
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());
  // Kept after the dialog closes, so its text stays put while it fades out.
  const [deleting, setDeleting] = useState<IChapterRecord | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const shownChapters = useMemo(() => listChapters(chapters, query), [chapters, query]);
  // Checked chapters, including those the filter hides. A deleted chapter drops out.
  const selectedChapters = chapters.filter((chapter) => selectedIds.has(chapter.id));
  const shownSelectedCount = shownChapters.filter((chapter) => selectedIds.has(chapter.id)).length;
  const isAllShownSelected =
    shownChapters.length > 0 && shownSelectedCount === shownChapters.length;
  const drillCount = chapters.reduce((sum, chapter) => sum + chapter.drillCount, 0);
  const ChapterList = view === EHomeView.Cards ? ChapterCards : ChapterTable;

  const updateQuery = (patch: Partial<IChapterListQuery>, replace = false) => {
    void navigate({ search: (previous) => ({ ...previous, ...patch }), replace });
  };

  const setSelected = useCallback((ids: Iterable<string>, isSelected: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);

      for (const id of ids) {
        if (isSelected) next.add(id);
        else next.delete(id);
      }

      return next;
    });
  }, []);

  // Keeps its identity, so checking one chapter re-renders only its own row or card.
  const selectChapter = useCallback(
    (chapter: IChapterRecord, isSelected: boolean) => setSelected([chapter.id], isSelected),
    [setSelected],
  );

  const exportChapter = (chapter: IChapterRecord) => {
    downloadFile(`${toFileName(chapter.name)}.pgn`, chapter.pgn, 'application/x-chess-pgn');
  };

  const deleteChapter = async (chapter: IChapterRecord) => {
    try {
      await removeChapter(chapter.id);
      setSelected([chapter.id], false);
    } catch (error) {
      toast.show({
        tone: 'error',
        title: `"${chapter.name}" could not be deleted`,
        description: describeStorageError(error),
      });
    }
  };

  // Nothing until the first read, so the empty state never flashes for a user with chapters.
  if (isLoading) return null;

  return (
    <StartSessionProvider>
      <div className="mx-auto flex w-full max-w-300 flex-col gap-7 px-6 pt-12 pb-16 md:px-12">
        <TitleRow>
          {chapters.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <StartSessionTrigger
                type={ESessionType.Train}
                chapters={selectedChapters}
                trigger={
                  <Button
                    variant="secondary"
                    icon={PlayIcon}
                    disabled={selectedChapters.length === 0}
                  >
                    {selectedChapters.length === 0
                      ? 'Train selected'
                      : `Train selected · ${selectedChapters.length}`}
                  </Button>
                }
              />
              <ImportChapterDialog trigger={<Button icon={PlusIcon}>Add chapter</Button>} />
            </div>
          )}
        </TitleRow>

        {chapters.length === 0 ? (
          <EmptyChapters />
        ) : (
          <>
            <p className="-mt-5 text-body-lg text-muted">
              {formatCount(chapters.length, 'chapter')} · {formatCount(drillCount, 'drill')}
            </p>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                  <SearchInput
                    aria-label="Search chapters"
                    placeholder="Search by name"
                    value={query.q}
                    onValueChange={(q) => updateQuery({ q }, true)}
                    className="min-w-55 flex-[0_1_320px]"
                  />
                  <SegmentedControl
                    aria-label="Target side"
                    options={SIDE_FILTER_OPTIONS}
                    value={query.side}
                    onValueChange={(side) => updateQuery({ side })}
                  />
                  <div className="flex-1" />
                  <Menu
                    trigger={
                      <Button variant="text" size="small" icon={SortIcon}>
                        {SORT_LABELS[query.sort]}
                      </Button>
                    }
                  >
                    {Object.values(EChapterSort).map((sort) => (
                      <MenuItem key={sort} onClick={() => updateQuery({ sort })}>
                        <span className="flex w-4.5 flex-none">
                          {sort === query.sort && <CheckIcon size={18} />}
                        </span>
                        {SORT_LABELS[sort]}
                      </MenuItem>
                    ))}
                  </Menu>
                  <SegmentedControl
                    aria-label="View"
                    options={VIEW_OPTIONS}
                    value={view}
                    onValueChange={setView}
                  />
                </div>

                <Checkbox
                  label={`${isAllShownSelected ? 'Deselect all' : 'Select all'} ${shownChapters.length}`}
                  checked={isAllShownSelected}
                  mark="minus"
                  onCheckedChange={() => {
                    setSelected(
                      shownChapters.map((chapter) => chapter.id),
                      !isAllShownSelected,
                    );
                  }}
                  className={cn(
                    'min-h-11 self-start px-1 font-semibold',
                    // Hidden, not removed, so the results below keep their place.
                    shownChapters.length === 0 && 'invisible',
                  )}
                />
              </div>

              {shownChapters.length > 0 ? (
                <ChapterList
                  chapters={shownChapters}
                  selectedIds={selectedIds}
                  onSelectChange={selectChapter}
                  onExport={exportChapter}
                  onDelete={(chapter) => {
                    setDeleting(chapter);
                    setIsDeleteOpen(true);
                  }}
                />
              ) : (
                <NoMatchingChapters
                  query={query}
                  onClearFilters={() => {
                    updateQuery({ q: DEFAULT_QUERY.q, side: DEFAULT_QUERY.side });
                  }}
                />
              )}
            </div>
          </>
        )}

        <DeleteChapterDialog
          chapter={deleting}
          open={isDeleteOpen}
          onOpenChange={setIsDeleteOpen}
          onConfirm={(chapter) => void deleteChapter(chapter)}
        />
      </div>
    </StartSessionProvider>
  );
}
