import { Link, useSearch } from '@tanstack/react-router';

import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { cn } from '@/utils/cn';

export interface IChapterNameLinkProps {
  /** The chapter the link opens. */
  chapter: IChapterRecord;
  /** Classes added to the link's own. */
  className?: string;
}

/** Shows a chapter's name on Home, cut short when long, as a link to its Chapter page. */
export function ChapterNameLink({ chapter, className }: IChapterNameLinkProps) {
  // Carried to the Chapter page, so its back link returns to the same list.
  const homeSearch = useSearch({ from: '/' });

  return (
    <Link
      to="/chapters/$chapterId"
      params={{ chapterId: chapter.id }}
      state={{ homeSearch }}
      title={chapter.name}
      className={cn(
        'block truncate rounded-sm font-serif text-lead text-text no-underline decoration-1 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link',
        className,
      )}
    >
      {chapter.name}
    </Link>
  );
}
