import { useEffect, useEffectEvent, useState } from 'react';

import { cn } from '@/utils/cn';

import { readCachedSource, requestSource } from './chess-board-preview-queue';
import { buildChessBoardPreviewSvg, type TBoardOrientation } from './chess-board-preview-svg';
import './ChessBoardPreview.css';

export interface IChessBoardPreviewProps {
  /** Where the pieces stand: the first field of a FEN, such as "rnbqkbnr/pppppppp/8/…". */
  'fen': string;
  /** The side shown at the bottom. Defaults to `'white'`. */
  'orientation'?: TBoardOrientation;
  /** The squares the last move went from and to, highlighted. */
  'lastMove'?: readonly [string, string] | null;
  /** What the picture shows, read by screen readers, e.g. "Last position of the drill". */
  'aria-label': string;
  /** The board's width in pixels, such as 64. Without it, the board fills its parent's width. */
  'size'?: number;
  /** Classes added to the board's own, such as its margin. */
  'className'?: string;
}

/** Used when the theme gives no last-move color. */
const FALLBACK_HIGHLIGHT = 'rgb(255 200 100 / 60%)';

let highlightColor: string | undefined;

/** Reads the theme's last-move color once. The picture can't read CSS variables itself. */
const readHighlightColor = () => {
  highlightColor ??=
    getComputedStyle(document.documentElement)
      .getPropertyValue('--color-square-last-move')
      .trim() || FALLBACK_HIGHLIGHT;
  return highlightColor;
};

/** Converts an SVG into an image source. */
const toDataUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/**
 * Shows a small, still picture of a position, such as the end of a drill. The squares show at
 * once. The pieces follow when the browser is idle, so a long list of boards doesn't slow its page.
 */
export function ChessBoardPreview({
  fen,
  orientation = 'white',
  lastMove = null,
  size,
  className,
  'aria-label': ariaLabel,
}: IChessBoardPreviewProps) {
  const key = `${fen}|${orientation}|${lastMove?.join('') ?? ''}`;
  const [built, setBuilt] = useState(() => ({ key, source: readCachedSource(key) }));
  const source = built.key === key ? built.source : readCachedSource(key);

  // Reads the props when the picture is built. The key holds all of them, so the effect below
  // needs only the key.
  const build = useEffectEvent(() => {
    const svg = buildChessBoardPreviewSvg({
      fen: fen,
      orientation: orientation,
      highlight: lastMove ?? [],
      highlightColor: readHighlightColor(),
    });
    return toDataUrl(svg);
  });

  useEffect(() => {
    if (source !== undefined) return;
    return requestSource(
      key,
      () => build(),
      (next) => setBuilt({ key, source: next }),
    );
  }, [key, source]);

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={cn(
        'mn-chess-board-preview relative aspect-square overflow-hidden rounded-[10px]',
        className,
      )}
      style={size === undefined ? undefined : { width: size }}
    >
      {source && (
        <img src={source} alt="" decoding="async" className="absolute inset-0 size-full" />
      )}
    </div>
  );
}
