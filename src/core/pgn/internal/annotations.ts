import { parseComment, type CommentShape, type CommentShapeColor } from 'chessops/pgn';
import { makeSquare } from 'chessops/util';

import { EShapeColor, type IShape } from '../types';

export interface IReadComment {
  comment: string | null;
  shapes: IShape[];
}

const SHAPE_COLOR: Record<CommentShapeColor, EShapeColor> = {
  green: EShapeColor.Green,
  red: EShapeColor.Red,
  yellow: EShapeColor.Yellow,
  blue: EShapeColor.Blue,
};

const convertToShape = (shape: CommentShape): IShape => {
  return {
    from: makeSquare(shape.from),
    to: shape.to === shape.from ? null : makeSquare(shape.to),
    color: SHAPE_COLOR[shape.color],
  };
};

/**
 * Reads the comments written after one move (`{...}` blocks in the PGN).
 * - Several comments after one move are joined with one space, in the order written.
 * - `[%cal Ge2e4,Rd2d4]` gives arrows, `[%csl Ye4]` gives square highlights.
 * - A `[%cal]` or `[%csl]` that doesn't match that form is removed like any other command.
 * - Every other `[%...]` command is removed and its value ignored.
 * - In what is left, runs of whitespace become one space, and the ends are trimmed.
 */
export const readComment = (comments: readonly string[] | undefined): IReadComment => {
  if (!comments?.length) return { comment: null, shapes: [] };

  const parsed = parseComment(comments.join(' '));
  const text = parsed.text
    .replace(/\[%[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return { comment: text || null, shapes: parsed.shapes.map(convertToShape) };
};

const isMoveQuality = (nag: number) => nag >= 1 && nag <= 6;
const isPosition = (nag: number) => nag >= 10 && nag <= 19;

/**
 * Keeps the first move-quality NAG ($1-$6), the first position NAG ($10-$19) and every other NAG,
 * in the order written.
 */
export const cleanNags = (nags: readonly number[] | undefined): number[] => {
  if (!nags) return [];

  let hasMoveQuality = false;
  let hasPosition = false;
  const kept: number[] = [];

  for (const nag of nags) {
    if (isMoveQuality(nag)) {
      if (hasMoveQuality) continue;
      hasMoveQuality = true;
    } else if (isPosition(nag)) {
      if (hasPosition) continue;
      hasPosition = true;
    }

    kept.push(nag);
  }

  return kept;
};
