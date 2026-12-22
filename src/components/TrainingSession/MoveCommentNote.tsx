import type { IMoveComment } from '@/core/training/types';
import { MessageIcon } from '@/ui/icons/icons';

import { formatMove, nameSide } from './training-session';

export interface IMoveCommentNoteProps {
  /** The comment, with the move it belongs to. */
  comment: IMoveComment;
}

/** Shows the author's comment under the move it belongs to, such as "White · 6.Be3". */
export function MoveCommentNote({ comment }: IMoveCommentNoteProps) {
  return (
    <div className="flex items-start gap-3 rounded bg-sunken px-4 py-3.5">
      <span className="flex-none pt-0.5 text-muted">
        <MessageIcon />
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-caption text-muted">
          {nameSide(comment.side)} · {formatMove(comment)}
        </p>
        <p className="text-body">{comment.text}</p>
      </div>
    </div>
  );
}
