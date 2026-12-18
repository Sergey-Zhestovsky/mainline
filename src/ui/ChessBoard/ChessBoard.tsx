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

export interface IChessBoardProps {
  /** The position to show. Defaults to the standard start position. A new value replaces the
   * pieces; moves made on the board since are dropped. */
  fen?: string;
  /** The side shown at the bottom. Defaults to `'white'`. */
  orientation?: Color;
  /** The from and to squares of the last move. */
  lastMove?: [Key, Key];
  /** The square of a picked-up piece. */
  selected?: Key;
  /** Where each piece may go. Given, pieces may only go there; left out, any piece goes anywhere. */
  destinations?: Map<Key, Key[]>;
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

/** The side to move, from the FEN's second field. */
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

// A square's top-left corner as a share of the board, from the side shown at the bottom.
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

/**
 * The chessboard. It owns one chessground instance and keeps it in step with its props.
 *
 * Keep the `lastMove`, `destinations`, `marks` and `arrows` values the same between renders
 * (store or memoise them) unless they really change. A new array or Map sends every overlay to
 * the board again, which drops a piece the user has picked up and the highlight of a move they
 * just made.
 */
export function ChessBoard({
  fen = START_FEN,
  orientation = 'white',
  lastMove,
  selected,
  destinations,
  check,
  marks,
  arrows,
  badges,
  movableColor,
  onMove,
  className,
}: IChessBoardProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const elementRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<Api>(null);
  // The first values go straight into the new instance; later changes go through api.set().
  const fenRef = useRef(fen);
  const orientationRef = useRef(orientation);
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

    return () => {
      api.destroy();
      apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (orientationRef.current === orientation) return;
    orientationRef.current = orientation;
    apiRef.current?.set({ orientation });
  }, [orientation]);

  // Also runs right after the instance is made, so it starts with these values too. A new
  // position goes in the same update, so the overlays given with it aren't cleared.
  // NOTE: every run sends all of these, so a change to one prop also resets `selected` and
  // `lastMove`; chessground copies even undefined values onto its state. Fine while callers pass
  // stable values. If one can't (for example, a wrapper that builds a new Map on every render),
  // split this into one effect per prop, each setting only its own part of the config.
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

    apiRef.current?.set(config);
  }, [fen, lastMove, selected, destinations, check, marks, arrows, movableColor]);

  return (
    <div className={cn('mn-board', movableColor === 'none' && 'mn-board-locked', className)}>
      <div ref={areaRef} className="mn-board-area">
        <div ref={elementRef} className="cg-wrap" />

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
      </div>
    </div>
  );
}
