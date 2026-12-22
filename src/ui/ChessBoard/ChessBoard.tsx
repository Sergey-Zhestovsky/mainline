import { Popover } from '@base-ui/react/popover';
import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import type { Color, Key } from '@lichess-org/chessground/types';
import { useEffect, useEffectEvent, useRef } from 'react';

import { CheckIcon, CloseIcon } from '@/ui/icons/icons';
import { cn } from '@/utils/cn';

import './ChessBoard.css';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** A color on a square: a correct or wrong move, a hinted piece, or a drop target. */
export type TSquareMark = 'ok' | 'bad' | 'hint' | 'drop';

/** An arrow's color: a hint, or the move to play in learn mode. */
export type TArrowBrush = 'hint' | 'learn';

export interface IChessBoardArrow {
  from: Key;
  to: Key;
  brush: TArrowBrush;
}

/** A badge on a square's corner: a move's result (tick, cross) or its PGN annotation. */
export type TBadgeKind =
  'ok' | 'bad' | 'brilliant' | 'good' | 'interesting' | 'dubious' | 'mistake' | 'blunder';

export interface IChessBoardBadge {
  square: Key;
  kind: TBadgeKind;
}

/** A piece a pawn may become. */
export type TPromotionRole = 'queen' | 'rook' | 'bishop' | 'knight';

/** A pawn that reached the last rank and waits for the piece it becomes. */
export interface IChessBoardPromotion {
  /** The square the pawn moved to. */
  square: Key;
  /** The pawn's side. */
  color: Color;
}

export interface IChessBoardProps {
  /**
   * The position to show. Defaults to the standard start position. A new value replaces the
   * pieces and drops moves made on the board since.
   */
  fen?: string;
  /** The side shown at the bottom. Defaults to `'white'`. */
  orientation?: Color;
  /** The from and to squares of the last move. */
  lastMove?: [Key, Key];
  /** The square of a picked-up piece. */
  selected?: Key;
  /** Where each piece may go. Left out, any piece goes anywhere. */
  destinations?: Map<Key, Key[]>;
  /** Shows dots on the squares a picked-up piece may go to. Defaults to true. */
  showDestinations?: boolean;
  /**
   * How long a piece takes to slide to its square, in ms. 0 turns the animation off, and so does
   * the system's reduced-motion setting. Defaults to 200.
   */
  animationMs?: number;
  /** The side whose king is in check. */
  check?: Color;
  /** Colors on squares. */
  marks?: Map<Key, TSquareMark>;
  /** Arrows over the board. */
  arrows?: IChessBoardArrow[];
  /** Badges on square corners. */
  badges?: IChessBoardBadge[];
  /** Whose pieces the user may move: one side, `'both'` or `'none'`. Defaults to `'both'`. */
  movableColor?: Color | 'both' | 'none';
  /** Called after the user moves a piece, with its from and to squares. */
  onMove?: (from: Key, to: Key) => void;
  /** A pawn waiting to be promoted. A piece picker opens over its square. */
  promotion?: IChessBoardPromotion;
  /**
   * Called with the piece picked for the promotion. Called with null when the picker closes
   * without one, and the board puts the pawn back.
   */
  onPromote?: (role: TPromotionRole | null) => void;
  /** The picker's accessible name. Defaults to `'Promote to'`. */
  promotionAriaLabel?: string;
  /** Classes added to the board's frame. */
  className?: string;
}

// The arrows' colors match the hint and learn overlays. The line is about a sixth of a square,
// in chessground's units of 1/64 square.
const ARROW_BRUSHES = {
  hint: { key: 'hint', color: '#1baca6', opacity: 0.9, lineWidth: 11 },
  learn: { key: 'learn', color: '#fcb22b', opacity: 0.95, lineWidth: 11 },
} satisfies Record<TArrowBrush, unknown>;

const NAG_GLYPHS: Partial<Record<TBadgeKind, string>> = {
  brilliant: '!!',
  good: '!',
  interesting: '!?',
  dubious: '?!',
  mistake: '?',
  blunder: '??',
};

const PROMOTION_ROLES: TPromotionRole[] = ['queen', 'knight', 'rook', 'bishop'];

const ROLE_NAMES: Record<TPromotionRole, string> = {
  queen: 'Queen',
  rook: 'Rook',
  bishop: 'Bishop',
  knight: 'Knight',
};

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** Reads the side to move from the FEN's second field. */
const turnColor = (fen: string): Color => (fen.split(' ')[1] === 'b' ? 'black' : 'white');

const overlayConfig = (props: IChessBoardProps) => {
  const movableColor = props.movableColor ?? 'both';

  return {
    lastMove: props.lastMove,
    selected: props.selected,
    check: props.check ?? false,
    movable: {
      free: !props.destinations,
      dests: props.destinations ?? new Map(),
      color: movableColor === 'none' ? undefined : movableColor,
    },
    highlight: { custom: new Map(props.marks) },
    drawable: {
      autoShapes: (props.arrows ?? []).map(({ from, to, brush }) => ({
        orig: from,
        dest: to,
        brush,
      })),
    },
  } satisfies Config;
};

/**
 * Keeps a dragged piece on the board. It moves the drag position chessground stored, so the
 * piece's center stays within the board. Up to half the piece may go past an edge.
 */
const clampToBoard = (api: Api) => {
  const drag = api.state.draggable.current;
  if (!drag) return;

  const { left, top, width, height } = api.state.dom.bounds();
  const [x, y] = drag.pos;
  drag.pos = [Math.min(Math.max(x, left), left + width), Math.min(Math.max(y, top), top + height)];
};

const squarePosition = (square: Key, orientation: Color) => {
  const file = 'abcdefgh'.indexOf(square.charAt(0));
  const rank = Number(square[1]) - 1;
  const column = orientation === 'white' ? file : 7 - file;
  const row = orientation === 'white' ? 7 - rank : rank;
  return { left: `${column * 12.5}%`, top: `${row * 12.5}%` };
};

function ChessBoardBadge({ kind }: { kind: TBadgeKind }) {
  const glyph = NAG_GLYPHS[kind];

  return (
    <span className={cn('mn-board-badge', `mn-board-badge-${kind}`)}>
      {kind === 'ok' && <CheckIcon className="mn-board-badge-icon" strokeWidth={3} />}
      {kind === 'bad' && <CloseIcon className="mn-board-badge-icon" strokeWidth={3} />}
      {glyph}
    </span>
  );
}

interface IChessBoardPromotionPickerProps extends IChessBoardPromotion {
  orientation: Color;
  ariaLabel: string;
  onPick: (role: TPromotionRole | null) => void;
}

/**
 * Shows the pieces a pawn may become, in a column that starts on its square and runs into the
 * board. Escape and a click outside close it without a piece.
 */
function ChessBoardPromotionPicker({
  square,
  color,
  orientation,
  ariaLabel,
  onPick,
}: IChessBoardPromotionPickerProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const position = squarePosition(square, orientation);
  const isTopRow = position.top === '0%';

  return (
    <div className="mn-board-overlay">
      <div ref={anchorRef} className="mn-board-badge-square" style={position} />

      <Popover.Root open modal onOpenChange={(open) => !open && onPick(null)}>
        <Popover.Portal>
          <Popover.Positioner
            anchor={anchorRef}
            side={isTopRow ? 'bottom' : 'top'}
            sideOffset={({ anchor }) => -anchor.height}
            className="z-30"
          >
            <Popover.Popup
              aria-label={ariaLabel}
              className={cn(
                'flex overflow-hidden bg-[#f1ece1]/90 shadow-[0_0_10px_2px_rgb(0_0_0/0.3)] transition-opacity duration-150 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0',
                isTopRow ? 'flex-col' : 'flex-col-reverse',
              )}
            >
              {PROMOTION_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  aria-label={ROLE_NAMES[role]}
                  onClick={() => onPick(role)}
                  className="group flex h-(--anchor-height) w-(--anchor-width) cursor-pointer items-center justify-center transition-colors duration-150 hover:bg-chip focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-link"
                >
                  <span
                    className={cn(
                      'mn-board-promotion-piece size-[90%] bg-cover transition-[scale] duration-150 ease-out group-hover:scale-108 motion-reduce:transition-none',
                      role,
                      color,
                    )}
                  />
                </button>
              ))}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

/**
 * Renders the chessboard. It owns one chessground instance and keeps it in step with its props.
 *
 * Keep `lastMove`, `destinations`, `marks` and `arrows` stable between renders, for example with
 * memoization. A new array or Map sends every overlay to the board again. That drops a picked-up
 * piece and the highlight of the last move.
 */
export function ChessBoard({
  fen = START_FEN,
  orientation = 'white',
  lastMove,
  selected,
  destinations,
  showDestinations = true,
  animationMs = 200,
  check,
  marks,
  arrows,
  badges,
  movableColor = 'both',
  onMove,
  promotion,
  onPromote,
  promotionAriaLabel = 'Promote to',
  className,
}: IChessBoardProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const elementRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<Api>(null);
  // The first values go into the new instance. Later changes go through api.set().
  const fenRef = useRef(fen);
  const orientationRef = useRef(orientation);
  // The overlays last sent, to put the board back when a promotion is called off.
  const overlayRef = useRef<Config>({});
  // Always calls the latest onMove, so a new callback doesn't need a new instance.
  const handleMove = useEffectEvent((from: Key, to: Key) => onMove?.(from, to));

  useEffect(() => {
    const element = elementRef.current;
    if (!element || !areaRef.current) return;

    const api = Chessground(element, {
      fen: fenRef.current,
      orientation: orientationRef.current,
      coordinates: true,
      turnColor: turnColor(fenRef.current),
      movable: {
        color: 'both',
        events: { after: handleMove },
      },
      premovable: { enabled: false },
      draggable: { showGhost: true },
      addDimensionsCssVarsTo: areaRef.current,
    });

    Object.assign(api.state.drawable.brushes, ARROW_BRUSHES);
    apiRef.current = api;

    // chessground's document listeners store the pointer as the drag position. These are added
    // after them, so they run next and pull that position back onto the board. pointermove would
    // run before mousemove and be overwritten.
    const handleDragMove = () => clampToBoard(api);
    document.addEventListener('mousemove', handleDragMove);
    document.addEventListener('touchmove', handleDragMove);

    return () => {
      document.removeEventListener('mousemove', handleDragMove);
      document.removeEventListener('touchmove', handleDragMove);
      api.destroy();
      apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    const isReduced = window.matchMedia?.(REDUCED_MOTION_QUERY).matches ?? false;
    const duration = isReduced ? 0 : animationMs;

    apiRef.current?.set({
      animation: { enabled: duration > 0, duration },
      movable: { showDests: showDestinations },
    });
  }, [animationMs, showDestinations]);

  useEffect(() => {
    if (orientationRef.current === orientation) return;
    orientationRef.current = orientation;
    apiRef.current?.set({ orientation });
  }, [orientation]);

  // Also runs right after the instance is made. A new position goes in the same update, so the
  // overlays given with it aren't cleared.
  // NOTE: every run sends all of these, and chessground copies even undefined values onto its
  // state. So a change to one prop also resets `selected` and `lastMove`. That is fine while
  // callers pass stable values. If one can't, split this into one effect per prop.
  useEffect(() => {
    const config: Config = overlayConfig({
      lastMove,
      selected,
      destinations,
      check,
      marks,
      arrows,
      movableColor,
    });

    if (fenRef.current !== fen) {
      fenRef.current = fen;
      config.fen = fen;
      config.turnColor = turnColor(fen);
    }

    overlayRef.current = config;
    apiRef.current?.set(config);
  }, [fen, lastMove, selected, destinations, check, marks, arrows, movableColor]);

  // chessground has already moved the pawn. Without a piece, it goes back to where it was.
  const handlePromote = (role: TPromotionRole | null) => {
    if (!role) {
      const fen = fenRef.current;
      apiRef.current?.set({ ...overlayRef.current, fen, turnColor: turnColor(fen) });
    }

    onPromote?.(role);
  };

  return (
    <div
      className={cn(
        'mn-board',
        movableColor === 'none' && 'mn-board-locked',
        movableColor !== 'none' && `mn-board-pickable-${movableColor}`,
        className,
      )}
    >
      <div ref={areaRef} className="mn-board-area">
        {/* chessground keeps the board's place on screen and measures it again only on a scroll
            or a resize. Content above can push the board down without either, and the press
            would then land on the wrong square. Pointer down comes before chessground's own
            mouse and touch events, so the press reads a fresh place. */}
        <div
          ref={elementRef}
          className="cg-wrap"
          onPointerDownCapture={() => apiRef.current?.state.dom.bounds.clear()}
        />

        {badges && badges.length > 0 && (
          <div className="mn-board-overlay">
            {badges.map(({ square, kind }) => (
              <div
                key={`${square}-${kind}`}
                className="mn-board-badge-square"
                style={squarePosition(square, orientation)}
              >
                <ChessBoardBadge kind={kind} />
              </div>
            ))}
          </div>
        )}

        {promotion && (
          <ChessBoardPromotionPicker
            square={promotion.square}
            color={promotion.color}
            orientation={orientation}
            ariaLabel={promotionAriaLabel}
            onPick={handlePromote}
          />
        )}
      </div>
    </div>
  );
}
