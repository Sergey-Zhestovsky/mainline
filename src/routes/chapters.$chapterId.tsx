import { createFileRoute, Link, useLocation } from '@tanstack/react-router';
import { useState } from 'react';

import { ChapterDetails } from '@/components/ChapterDetails/ChapterDetails';
import { ChapterDrills } from '@/components/ChapterDrills/ChapterDrills';
import { formatAddedDate } from '@/components/ChapterList/chapter-list';
import { DeleteChapterDialog } from '@/components/DeleteChapterDialog/DeleteChapterDialog';
import { NotFoundPage } from '@/components/NotFoundPage/NotFoundPage';
import { StartSessionProvider } from '@/components/StartSession/StartSessionProvider';
import { StartSessionTrigger } from '@/components/StartSession/StartSessionTrigger';
import { ESessionType } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { describeStorageError } from '@/data/errors';
import { useChapter } from '@/hooks/useChapter';
import { useChapters } from '@/hooks/useChapters';
import { Button } from '@/ui/Button/Button';
import { IconButton } from '@/ui/IconButton/IconButton';
import {
  ChevronLeftIcon,
  DownloadIcon,
  GraduationCapIcon,
  MoreIcon,
  PlayIcon,
  TrashIcon,
} from '@/ui/icons/icons';
import { Menu, MenuItem } from '@/ui/Menu/Menu';
import { useToast } from '@/ui/Toast/useToast';
import { downloadFile, toFileName } from '@/utils/download-file';
import { formatCount } from '@/utils/format-count';

export const Route = createFileRoute('/chapters/$chapterId')({
  component: ChapterPage,
});

/**
 * Shows one chapter: its drills, which can be trained, learned, exported and deleted one by one or
 * together, and its title, side and PGN, which can be edited in place.
 */
function ChapterPage() {
  const { chapterId } = Route.useParams();
  const navigate = Route.useNavigate();
  const toast = useToast();
  // Home's search, filter and sort when the chapter was opened from Home. Empty otherwise.
  const homeSearch = useLocation({ select: (location) => location.state.homeSearch }) ?? {};
  const { chapter, isLoading } = useChapter(chapterId);
  const { removeChapter } = useChapters();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  // Set while the chapter is deleted and the page leaves, so "not found" never flashes.
  const [isLeaving, setIsLeaving] = useState(false);

  const deleteChapter = async (deleting: IChapterRecord) => {
    setIsLeaving(true);

    try {
      await removeChapter(deleting.id);
      await navigate({ to: '/', search: homeSearch });
    } catch (error) {
      setIsLeaving(false);
      toast.show({
        tone: 'error',
        title: `"${deleting.name}" could not be deleted`,
        description: describeStorageError(error),
      });
    }
  };

  const exportChapter = (exporting: IChapterRecord) => {
    downloadFile(`${toFileName(exporting.name)}.pgn`, exporting.pgn, 'application/x-chess-pgn');
  };

  if (isLoading || isLeaving) return null;
  if (!chapter) return <NotFoundPage />;

  return (
    <StartSessionProvider>
      <div className="mx-auto flex w-full max-w-300 flex-col gap-6 px-6 pt-8 pb-16 md:px-12">
        <Link
          to="/"
          search={homeSearch}
          className="-mb-3 -ml-1.5 inline-flex min-h-11 items-center gap-1.5 self-start rounded-sm text-body font-semibold text-muted no-underline hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
        >
          <ChevronLeftIcon size={18} />
          Chapters
        </Link>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4 sm:flex-nowrap">
            <h1
              title={chapter.name}
              className="my-[-0.2em] min-w-0 flex-[0_1_auto] truncate py-[0.2em] pr-[0.1em] font-serif text-h1"
            >
              {chapter.name}
            </h1>

            <div className="ml-auto flex flex-none items-center gap-3">
              <StartSessionTrigger
                type={ESessionType.Learn}
                chapters={[chapter]}
                trigger={
                  <Button variant="secondary" icon={GraduationCapIcon}>
                    Learn chapter
                  </Button>
                }
              />
              <StartSessionTrigger
                type={ESessionType.Train}
                chapters={[chapter]}
                trigger={<Button icon={PlayIcon}>Train chapter</Button>}
              />
              <Menu
                trigger={
                  <IconButton variant="outline" icon={MoreIcon} aria-label="More chapter actions" />
                }
              >
                <MenuItem icon={DownloadIcon} onClick={() => exportChapter(chapter)}>
                  Export PGN
                </MenuItem>
                <MenuItem icon={TrashIcon} danger onClick={() => setIsDeleteOpen(true)}>
                  Delete chapter…
                </MenuItem>
              </Menu>
            </div>
          </div>

          <p className="m-0 text-body text-muted">
            {formatCount(chapter.drillCount, 'drill')} · Added {formatAddedDate(chapter.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-start gap-6">
          <ChapterDrills chapter={chapter} />
          <ChapterDetails chapter={chapter} />
        </div>

        <DeleteChapterDialog
          chapter={chapter}
          open={isDeleteOpen}
          onOpenChange={setIsDeleteOpen}
          onConfirm={(deleting) => void deleteChapter(deleting)}
        />
      </div>
    </StartSessionProvider>
  );
}
